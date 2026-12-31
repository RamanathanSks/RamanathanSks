import { Component, HostListener, OnInit, OnDestroy, Inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { Title } from '@angular/platform-browser';
import { Subscription } from 'rxjs';
import { ImageserviceService } from '../imageservice.service';
import { CARDS, GALLERY, IMAGELST, TILES } from '../Model/interface';
import { environment } from 'src/environments/environment.prod';

export type GalleryTab = 'all' | 'stories' | 'frames' | 'moments' | 'favorites';

@Component({
  selector: 'app-gallery',
  templateUrl: './gallery.component.html',
  styleUrls: ['./gallery.component.css'],
  standalone: false,
})
export class GalleryComponent implements OnInit, OnDestroy {
  cardsimgList: CARDS[] = [];
  carouselImgList: GALLERY[] = [];
  imageList: IMAGELST[] = [];
  tilesImgList: TILES[] = [];
  isLoading = signal(true);
  activeTab = signal<GalleryTab>('all');
  activeSlide = signal(0);
  readonly featuredSkeletons = [0, 1, 2, 3];
  readonly masonrySkeletonHeights = [260, 340, 220, 300, 320, 240, 280, 360];

  topBackgroundImages: string[] = environment.IMAGES.CAROUSEL;
  instagramUrl = environment.INSTAGRAM_URL;
  imgurl = environment.IMAGES.GALLERY_ME;

  loadedImages: Set<string> = new Set();
  private dataSub?: Subscription;
  private carouselTimer?: ReturnType<typeof setInterval>;

  constructor(
    private imgser: ImageserviceService,
    private title: Title,
    private dialog: MatDialog,
  ) {
    this.title.setTitle('Gallery | Ramanathan');
  }

  get displayedStories(): CARDS[] {
    if (this.activeTab() === 'favorites') {
      return this.cardsimgList.filter((item) => item.color === 'warn');
    }
    return this.cardsimgList;
  }

  get favoriteCount(): number {
    return this.cardsimgList.filter((item) => item.color === 'warn').length;
  }

  setActiveTab(tab: GalleryTab): void {
    this.activeTab.set(tab);
  }

  showSection(section: 'stories' | 'frames' | 'moments'): boolean {
    const current = this.activeTab();
    if (current === 'favorites') {
      return section === 'stories';
    }
    return current === 'all' || current === section;
  }

  nextSlide(): void {
    const len = this.topBackgroundImages.length;
    if (len > 1) {
      this.activeSlide.update((i) => (i + 1) % len);
    }
  }

  prevSlide(): void {
    const len = this.topBackgroundImages.length;
    if (len > 1) {
      this.activeSlide.update((i) => (i - 1 + len) % len);
    }
  }

  goToSlide(index: number): void {
    this.activeSlide.set(index);
  }

  private carouselTouchStartX = 0;
  private carouselTouchStartY = 0;

  pauseCarousel(): void {
    if (this.carouselTimer) {
      clearInterval(this.carouselTimer);
      this.carouselTimer = undefined;
    }
  }

  resumeCarousel(): void {
    this.pauseCarousel();
    if (this.topBackgroundImages.length > 1) {
      this.carouselTimer = setInterval(() => this.nextSlide(), 4000);
    }
  }

  onCarouselTouchStart(event: TouchEvent): void {
    const touch = event.changedTouches?.[0];
    if (!touch) {
      return;
    }
    this.carouselTouchStartX = touch.clientX;
    this.carouselTouchStartY = touch.clientY;
    this.pauseCarousel();
  }

  onCarouselTouchEnd(event: TouchEvent): void {
    const touch = event.changedTouches?.[0];
    if (touch && this.topBackgroundImages.length > 1) {
      const deltaX = touch.clientX - this.carouselTouchStartX;
      const deltaY = touch.clientY - this.carouselTouchStartY;
      if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > Math.abs(deltaY)) {
        if (deltaX < 0) {
          this.nextSlide();
        } else {
          this.prevSlide();
        }
      }
    }
    this.resumeCarousel();
  }

  ngOnInit(): void {
    this.dataSub = this.imgser.getManifest$().subscribe({
      next: (manifest) => {
        const favorites = this.imgser.getFavorites();
        this.carouselImgList = manifest.carousel;
        this.cardsimgList = manifest.cards.map((card) => {
          const isFav = favorites.has(card.url);
          return {
            ...card,
            color: isFav ? 'warn' : 'none',
            likeCnt: isFav ? (card.likeCnt || 0) + 1 : card.likeCnt || 0,
          };
        });
        if (manifest.home.length > 0) {
          this.topBackgroundImages = manifest.home.map((item) => item.url);
        }
        this.imageList = manifest.images;
        this.tilesImgList = manifest.tiles;
        this.isLoading.set(false);

        // Preload above-the-fold hero & first couple of highlights for instant display
        this.imgser.preloadImages([
          ...this.topBackgroundImages.slice(0, 3),
          ...this.carouselImgList.slice(0, 2).map((i) => i.url),
        ]);
        this.resumeCarousel();
      },
      error: () => {
        this.isLoading.set(false);
      },
    });
  }

  changeColor(url: string): void {
    const isNowFavorited = this.imgser.toggleFavorite(url);
    for (const item of this.cardsimgList) {
      if (item.url === url) {
        if (isNowFavorited) {
          item.likeCnt = (item.likeCnt || 0) + 1;
          item.color = 'warn';
          if (this.imgser.feedbackNotify) {
            this.imgser.openSnackBar('Thank you for valuable feedback...❤️');
            this.imgser.feedbackNotify = false;
          }
        } else {
          item.likeCnt = item.likeCnt > 0 ? item.likeCnt - 1 : 0;
          item.color = 'none';
        }
      }
    }
  }

  onImageLoad(key: string): void {
    this.loadedImages.add(key);
  }

  isImageLoaded(key: string): boolean {
    return this.loadedImages.has(key);
  }

  ngOnDestroy(): void {
    this.dataSub?.unsubscribe();
    this.pauseCarousel();
  }

  viewPhoto(index = 0, images: { url: string }[] = this.cardsimgList): void {
    this.dialog.open(PhotoDialog, {
      data: {
        images,
        index,
      },
      panelClass: 'full-screen-dialog',
      maxWidth: '100vw',
      maxHeight: '100vh',
      height: '100%',
      width: '100%',
    });
  }
}

@Component({
  selector: 'app-photo-dialog',
  template: `
    <div
      class="light-box-container"
      (touchstart)="onTouchStart($event)"
      (touchend)="onTouchEnd($event)"
    >
      <div class="lightbox-overlay" (click)="close()"></div>

      <div class="lightbox-content">
        <button class="close-btn" aria-label="Close lightbox" (click)="close()">
          <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
            <path
              d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"
            />
          </svg>
        </button>

        @if (data.images.length > 1) {
          <button class="nav-btn prev" aria-label="Previous photo" (click)="prev()">
            <svg viewBox="0 0 24 24" width="48" height="48" fill="currentColor">
              <path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z" />
            </svg>
          </button>
        }

        <div class="image-wrapper">
          @if (!isImageLoaded) {
            <div class="lightbox-skeleton skeleton-shimmer" aria-hidden="true"></div>
          }
          <img
            [src]="data.images[currentIndex].url"
            class="lightbox-img"
            [class.loaded]="isImageLoaded"
            (load)="onImageLoad()"
            (error)="onImageLoad()"
            alt="Enlarged view"
          />
        </div>

        @if (data.images.length > 1) {
          <button class="nav-btn next" aria-label="Next photo" (click)="next()">
            <svg viewBox="0 0 24 24" width="48" height="48" fill="currentColor">
              <path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z" />
            </svg>
          </button>
        }

        <div class="lightbox-footer">
          <span class="index-indicator">{{ currentIndex + 1 }} / {{ data.images.length }}</span>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .light-box-container {
        position: fixed;
        top: 0;
        left: 0;
        width: 100vw;
        height: 100vh;
        background: rgba(0, 0, 0, 0.95);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 10000;
        animation: fluidFade 220ms var(--ease-fluid) both;
      }
      .lightbox-overlay {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
      }
      .lightbox-content {
        position: relative;
        display: flex;
        justify-content: center;
        align-items: center;
        width: 100%;
        height: 100%;
        padding: 2rem;
      }
      .image-wrapper {
        position: relative;
        display: flex;
        justify-content: center;
        align-items: center;
        min-width: min(70vw, 480px);
        min-height: min(50vh, 360px);
      }
      .lightbox-skeleton {
        position: absolute;
        inset: 0;
        border-radius: 12px;
      }
      .lightbox-img {
        max-width: 90vw;
        max-height: 85vh;
        object-fit: contain;
        border-radius: 8px;
        box-shadow: 0 0 50px rgba(0, 0, 0, 0.5);
        opacity: 0;
        transition: opacity 280ms var(--ease-fluid);
      }
      .lightbox-img.loaded {
        opacity: 1;
        animation: zoomIn 280ms var(--ease-fluid) both;
      }
      @keyframes zoomIn {
        from {
          transform: scale(0.97);
          opacity: 0;
        }
        to {
          transform: scale(1);
          opacity: 1;
        }
      }
      .close-btn {
        position: absolute;
        top: 2rem;
        right: 2rem;
        background: rgba(255, 255, 255, 0.1);
        border: none;
        color: white;
        width: 50px;
        height: 50px;
        border-radius: 50%;
        cursor: pointer;
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 10;
        transition:
          background-color var(--duration-fast) ease,
          transform var(--duration-fast) var(--ease-fluid);
      }
      .close-btn:hover {
        background: rgba(255, 255, 255, 0.2);
        transform: scale(1.05);
      }
      .close-btn:active {
        transform: scale(0.95);
      }
      .nav-btn {
        position: absolute;
        top: 50%;
        transform: translateY(-50%);
        background: rgba(255, 255, 255, 0.1);
        border: none;
        color: white;
        width: 60px;
        height: 100px;
        cursor: pointer;
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 5;
        transition: background-color var(--duration-fast) ease;
      }
      .nav-btn:hover {
        background: rgba(255, 255, 255, 0.2);
      }
      .nav-btn.prev {
        left: 0;
        border-radius: 0 100px 100px 0;
      }
      .nav-btn.next {
        right: 0;
        border-radius: 100px 0 0 100px;
      }
      .nav-btn mat-icon {
        font-size: 3rem;
        width: 3rem;
        height: 3rem;
      }
      .lightbox-footer {
        position: absolute;
        bottom: 2rem;
        color: rgba(255, 255, 255, 0.5);
        font-family: 'Outfit', sans-serif;
        font-size: 1rem;
        letter-spacing: 2px;
      }
      @media (max-width: 600px) {
        .lightbox-content {
          padding: 0.75rem;
        }
        .image-wrapper {
          min-width: 80vw;
          min-height: 40vh;
        }
        .lightbox-img {
          max-width: 96vw;
          max-height: 78vh;
        }
        .close-btn {
          top: 1rem;
          right: 1rem;
          width: 42px;
          height: 42px;
        }
        .nav-btn {
          width: 40px;
          height: 68px;
          background: rgba(255, 255, 255, 0.08);
        }
        .nav-btn svg {
          width: 32px;
          height: 32px;
        }
        .lightbox-footer {
          bottom: 1.25rem;
          font-size: 0.9rem;
        }
      }
    `,
  ],
  standalone: false,
})
export class PhotoDialog {
  currentIndex: number;
  isImageLoaded = false;
  private touchStartX = 0;
  private touchStartY = 0;

  constructor(
    public dialogRef: MatDialogRef<PhotoDialog>,
    @Inject(MAT_DIALOG_DATA) public data: { images: { url: string }[]; index: number },
    private imgser: ImageserviceService,
  ) {
    this.currentIndex = data.index;
    this.preloadAdjacent();
  }

  onImageLoad(): void {
    this.isImageLoaded = true;
  }

  close(): void {
    this.dialogRef.close();
  }

  next(): void {
    if (this.data.images.length <= 1) {
      return;
    }
    this.isImageLoaded = false;
    this.currentIndex = (this.currentIndex + 1) % this.data.images.length;
    this.preloadAdjacent();
  }

  prev(): void {
    if (this.data.images.length <= 1) {
      return;
    }
    this.isImageLoaded = false;
    this.currentIndex = (this.currentIndex - 1 + this.data.images.length) % this.data.images.length;
    this.preloadAdjacent();
  }

  onTouchStart(event: TouchEvent): void {
    const touch = event.changedTouches?.[0];
    if (!touch) {
      return;
    }
    this.touchStartX = touch.clientX;
    this.touchStartY = touch.clientY;
  }

  onTouchEnd(event: TouchEvent): void {
    const touch = event.changedTouches?.[0];
    if (!touch) {
      return;
    }
    const deltaX = touch.clientX - this.touchStartX;
    const deltaY = touch.clientY - this.touchStartY;
    if (deltaY > 90 && Math.abs(deltaY) > Math.abs(deltaX)) {
      this.close();
      return;
    }
    if (this.data.images.length > 1 && Math.abs(deltaX) > 40 && Math.abs(deltaX) > Math.abs(deltaY)) {
      if (deltaX < 0) {
        this.next();
      } else {
        this.prev();
      }
    }
  }

  private preloadAdjacent(): void {
    const len = this.data.images.length;
    if (len <= 1) {
      return;
    }
    const nextUrl = this.data.images[(this.currentIndex + 1) % len]?.url;
    const prevUrl = this.data.images[(this.currentIndex - 1 + len) % len]?.url;
    this.imgser.preloadImages([nextUrl, prevUrl].filter(Boolean));
  }

  @HostListener('window:keydown', ['$event'])
  handleKeyDown(event: KeyboardEvent): void {
    if (event.key === 'ArrowRight') this.next();
    if (event.key === 'ArrowLeft') this.prev();
    if (event.key === 'Escape') this.close();
  }
}
