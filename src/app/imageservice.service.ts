import { Inject, Injectable, InjectionToken, Optional } from '@angular/core';
import { Observable, of } from 'rxjs';
import { map, shareReplay } from 'rxjs/operators';
import { MatSnackBar } from '@angular/material/snack-bar';
import { environment } from 'src/environments/environment.prod';
import {
  CARDS,
  GALLERY,
  HOME,
  IMAGELST,
  StorageManifest,
  StorageObjectItem,
  TILES,
} from './Model/interface';

const MANIFEST_CACHE_KEY = 'ram_port_storage_manifest_v3';
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes fresh window; stale cache still serves instantly via SWR
const FAVORITES_STORAGE_KEY = 'ram_port_favorites_v1';
const IMAGE_EXT_REGEX = /\.(jpe?g|png|webp|avif|gif)$/i;

export const STORAGE_FOLDERS = {
  PROFILE: 'profile/',
  HERO: 'hero/',
  HIGHLIGHTS: 'highlights/',
  STORIES: 'stories/',
  FRAMES: 'frames/',
  MOMENTS: 'moments/',
} as const;

interface CachedManifest {
  timestamp: number;
  data: StorageManifest;
}

interface StorageListResponse {
  items?: StorageObjectItem[];
  nextPageToken?: string;
}

export type StorageBucketFetcher = () => Promise<StorageObjectItem[]>;

export const STORAGE_BUCKET_FETCHER = new InjectionToken<StorageBucketFetcher>(
  'STORAGE_BUCKET_FETCHER',
);

const naturalCompare = (a: string, b: string): number =>
  a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });

const EMPTY_MANIFEST: StorageManifest = {
  home: [],
  carousel: [],
  cards: [],
  images: [],
  tiles: [],
  assets: {},
};

@Injectable({
  providedIn: 'root',
})
export class ImageserviceService {
  feedbackNotify = true;

  carouselImgList: GALLERY[] = [];
  cardsimgList: CARDS[] = [];
  homeImgList: HOME[] = [];
  imageList: IMAGELST[] = [];
  tilesImgList: TILES[] = [];

  private manifest$?: Observable<StorageManifest>;
  private preloadedUrls = new Set<string>();
  private bypassCacheOnReload = this.isPageReload();
  private readonly storageBucket = environment.firebase?.storageBucket || 'ram-port.appspot.com';

  constructor(
    private _snackBar: MatSnackBar,
    @Optional() @Inject(STORAGE_BUCKET_FETCHER) private customFetcher?: StorageBucketFetcher | null,
  ) {}

  /**
   * Single-request dynamic manifest for the entire Firebase Storage bucket.
   * Uses in-memory replay + localStorage Stale-While-Revalidate (SWR) so repeat visits
   * render instantaneously while newly uploaded images appear automatically.
   */
  getManifest$(): Observable<StorageManifest> {
    if (!this.manifest$) {
      this.manifest$ = this.createManifestStream().pipe(shareReplay(1));
    }
    return this.manifest$;
  }

  /** Fetch gallery Highlights items (Storage folder: highlights/). */
  getCarouselObs$(): Observable<GALLERY[]> {
    return this.getManifest$().pipe(map((manifest) => manifest.carousel));
  }

  /** Fetch Visual Stories masonry items (Storage folder: stories/). */
  getCardImgObs$(): Observable<CARDS[]> {
    return this.getManifest$().pipe(map((manifest) => manifest.cards));
  }

  /** Fetch Gallery Hero & Bottom Carousel items (Storage folder: hero/). */
  getHomeObs$(): Observable<HOME[]> {
    return this.getManifest$().pipe(map((manifest) => manifest.home));
  }

  /** Fetch Frames masonry items (Storage folder: frames/). */
  getImageObs$(): Observable<IMAGELST[]> {
    return this.getManifest$().pipe(map((manifest) => manifest.images));
  }

  /** Fetch Moments masonry items (Storage folder: moments/). */
  getTilesObs$(): Observable<TILES[]> {
    return this.getManifest$().pipe(map((manifest) => manifest.tiles));
  }

  /** Warm browser & Service Worker image cache for high-priority or adjacent images. */
  preloadImages(urls: string[]): void {
    if (typeof Image === 'undefined') {
      return;
    }
    for (const url of urls) {
      if (!url || this.preloadedUrls.has(url)) {
        continue;
      }
      this.preloadedUrls.add(url);
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
    }
  }

  /** Returns the set of image URLs favorited by the visitor in localStorage. */
  getFavorites(): Set<string> {
    try {
      const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
      if (!raw) {
        return new Set<string>();
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? new Set<string>(parsed) : new Set<string>();
    } catch {
      return new Set<string>();
    }
  }

  /** Toggles a card image URL in localStorage and returns the new favorited state. */
  toggleFavorite(url: string): boolean {
    const favorites = this.getFavorites();
    const isNowFavorited = !favorites.has(url);
    if (isNowFavorited) {
      favorites.add(url);
    } else {
      favorites.delete(url);
    }
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify([...favorites]));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
    return isNowFavorited;
  }

  openSnackBar(message: string): void {
    this._snackBar.open(message, '', {
      duration: 1000,
    });
  }

  private createManifestStream(): Observable<StorageManifest> {
    const cached = this.readManifestCache();
    const isFresh = cached !== null && Date.now() - cached.timestamp <= CACHE_TTL_MS;

    // Fast path: fresh cache & not an explicit reload -> 0 network requests
    if (cached && isFresh && !this.bypassCacheOnReload) {
      this.syncLists(cached.data);
      return of(cached.data);
    }

    return new Observable<StorageManifest>((subscriber) => {
      // Stale-While-Revalidate: emit cached manifest immediately so UI renders in 0ms
      if (cached && !this.bypassCacheOnReload) {
        this.syncLists(cached.data);
        subscriber.next(cached.data);
      }

      const fetcher = this.customFetcher ?? this.defaultStorageFetcher;
      fetcher()
        .then((objects) => {
          const manifest = this.buildManifest(objects);
          this.syncLists(manifest);
          this.writeManifestCache(manifest);
          this.syncServiceWorkerCache(manifest);
          subscriber.next(manifest);
          subscriber.complete();
        })
        .catch((error) => {
          console.error('Error fetching Firebase Storage manifest:', error);
          if (!cached || this.bypassCacheOnReload) {
            const fallback = cached?.data ?? EMPTY_MANIFEST;
            this.syncLists(fallback);
            subscriber.next(fallback);
          }
          subscriber.complete();
        });
    });
  }

  private defaultStorageFetcher: StorageBucketFetcher = async (): Promise<StorageObjectItem[]> => {
    const allItems: StorageObjectItem[] = [];
    let pageToken: string | undefined;

    do {
      const url = new URL(`https://firebasestorage.googleapis.com/v0/b/${this.storageBucket}/o`);
      if (pageToken) {
        url.searchParams.set('pageToken', pageToken);
      }
      const response = await fetch(url.toString());
      if (!response.ok) {
        throw new Error(`Storage list request failed (${response.status})`);
      }
      const json = (await response.json()) as StorageListResponse;
      if (Array.isArray(json.items)) {
        allItems.push(...json.items);
      }
      pageToken = json.nextPageToken;
    } while (pageToken);

    return allItems;
  };

  private buildManifest(objects: StorageObjectItem[]): StorageManifest {
    const manifest: StorageManifest = {
      home: [],
      carousel: [],
      cards: [],
      images: [],
      tiles: [],
      assets: {},
    };

    const imageObjects = objects
      .filter((item) => item?.name && !item.name.endsWith('/') && IMAGE_EXT_REGEX.test(item.name))
      .sort((a, b) => naturalCompare(a.name, b.name));

    for (const item of imageObjects) {
      const path = item.name;
      const lowerPath = path.toLowerCase();
      const bucket = item.bucket || this.storageBucket;
      const url = this.buildPublicMediaUrl(bucket, path);
      const fileName = path.split('/').pop() ?? path;

      if (lowerPath.startsWith(STORAGE_FOLDERS.STORIES)) {
        manifest.cards.push({
          id: path,
          url,
          likeCnt: 0,
          des: this.extractTitle(fileName),
          color: 'none',
        });
      } else if (lowerPath.startsWith(STORAGE_FOLDERS.HERO)) {
        manifest.home.push({ url, name: fileName });
      } else if (lowerPath.startsWith(STORAGE_FOLDERS.HIGHLIGHTS)) {
        manifest.carousel.push({ url, name: fileName });
      } else if (lowerPath.startsWith(STORAGE_FOLDERS.FRAMES)) {
        manifest.images.push({ url, name: fileName });
      } else if (lowerPath.startsWith(STORAGE_FOLDERS.MOMENTS)) {
        manifest.tiles.push({ url, name: fileName });
      } else if (lowerPath.startsWith(STORAGE_FOLDERS.PROFILE)) {
        const lowerFile = fileName.toLowerCase();
        if (lowerFile.startsWith('foto.')) {
          manifest.assets.profile = url;
        } else if (lowerFile.startsWith('me.bw.')) {
          manifest.assets.aboutBw = url;
        } else if (lowerFile.startsWith('me.color.')) {
          manifest.assets.aboutColor = url;
        } else if (lowerFile.startsWith('name.')) {
          manifest.assets.logo = url;
        } else if (lowerFile.startsWith('insta_barcode.')) {
          manifest.assets.barcode = url;
        }
      }
    }

    return manifest;
  }

  private buildPublicMediaUrl(bucket: string, objectPath: string): string {
    return `https://firebasestorage.googleapis.com/v0/b/${bucket}/o/${encodeURIComponent(objectPath)}?alt=media`;
  }

  private extractTitle(fileName: string): string {
    const withoutExt = fileName.replace(/\.[^.]+$/, '');
    return withoutExt.replace(/[-_]+/g, ' ').trim() || 'Photography Piece';
  }

  private syncLists(manifest: StorageManifest): void {
    this.homeImgList = manifest.home;
    this.carouselImgList = manifest.carousel;
    this.cardsimgList = manifest.cards;
    this.imageList = manifest.images;
    this.tilesImgList = manifest.tiles;
  }

  private readManifestCache(): CachedManifest | null {
    try {
      const raw = localStorage.getItem(MANIFEST_CACHE_KEY);
      if (!raw) {
        return null;
      }
      const parsed = JSON.parse(raw) as CachedManifest;
      if (!parsed || !parsed.data || !Array.isArray(parsed.data.cards)) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  private writeManifestCache(data: StorageManifest): void {
    try {
      const payload: CachedManifest = {
        timestamp: Date.now(),
        data,
      };
      localStorage.setItem(MANIFEST_CACHE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }

  private syncServiceWorkerCache(manifest: StorageManifest): void {
    try {
      if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
        return;
      }
      const controller = navigator.serviceWorker.controller;
      if (!controller) {
        return;
      }
      const activeUrls = [
        ...manifest.home.map((i) => i.url),
        ...manifest.carousel.map((i) => i.url),
        ...manifest.cards.map((i) => i.url),
        ...manifest.images.map((i) => i.url),
        ...manifest.tiles.map((i) => i.url),
        ...Object.values(manifest.assets).filter((u): u is string => Boolean(u)),
      ];
      controller.postMessage({ type: 'PRUNE_CACHE', activeUrls });
    } catch {
      // Ignore service worker messaging errors
    }
  }

  private isPageReload(): boolean {
    try {
      const nav = performance.getEntriesByType('navigation')[0] as
        | PerformanceNavigationTiming
        | undefined;
      return nav?.type === 'reload';
    } catch {
      return false;
    }
  }
}
