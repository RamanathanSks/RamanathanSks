import { TestBed } from '@angular/core/testing';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { firstValueFrom } from 'rxjs';
import {
  ImageserviceService,
  STORAGE_BUCKET_FETCHER,
  StorageBucketFetcher,
} from './imageservice.service';

describe('ImageserviceService', () => {
  let service: ImageserviceService;
  let mockFetcher: ReturnType<typeof vi.fn<StorageBucketFetcher>>;

  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();

    mockFetcher = vi.fn<StorageBucketFetcher>().mockResolvedValue([
      { name: 'hero/1.jpeg', bucket: 'ram-port.appspot.com' },
      { name: 'hero/2.jpeg', bucket: 'ram-port.appspot.com' },
      { name: 'stories/IMG10.jpeg', bucket: 'ram-port.appspot.com' },
      { name: 'stories/IMG2.jpeg', bucket: 'ram-port.appspot.com' },
      { name: 'highlights/img1.jpg', bucket: 'ram-port.appspot.com' },
      { name: 'frames/IMG1.jpg', bucket: 'ram-port.appspot.com' },
      { name: 'moments/IMG1.jpeg', bucket: 'ram-port.appspot.com' },
      { name: 'moments/', bucket: 'ram-port.appspot.com' },
      { name: 'notes.txt', bucket: 'ram-port.appspot.com' },
      { name: 'profile/foto.png', bucket: 'ram-port.appspot.com' },
    ]);

    TestBed.configureTestingModule({
      imports: [MatSnackBarModule],
      providers: [{ provide: STORAGE_BUCKET_FETCHER, useValue: mockFetcher }],
    });
    service = TestBed.inject(ImageserviceService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should dynamically map Storage folders to sections with natural sorting', async () => {
    const manifest = await firstValueFrom(service.getManifest$());

    expect(mockFetcher).toHaveBeenCalledTimes(1);
    expect(manifest.home.length).toBe(2);
    expect(manifest.carousel.length).toBe(1);
    expect(manifest.cards.length).toBe(2);
    expect(manifest.images.length).toBe(1);
    expect(manifest.tiles.length).toBe(1);
    expect(manifest.assets.profile).toContain('profile%2Ffoto.png?alt=media');

    // Natural numeric sort: IMG2 before IMG10
    expect(manifest.cards[0].id).toBe('stories/IMG2.jpeg');
    expect(manifest.cards[1].id).toBe('stories/IMG10.jpeg');
  });

  it('should serve subsequent calls from localStorage cache without extra fetches', async () => {
    await firstValueFrom(service.getManifest$());
    expect(mockFetcher).toHaveBeenCalledTimes(1);

    const freshService = new ImageserviceService(
      TestBed.inject(MatSnackBar),
      mockFetcher as unknown as StorageBucketFetcher,
    );
    const cachedCards = await firstValueFrom(freshService.getCardImgObs$());

    expect(cachedCards.length).toBe(2);
    expect(mockFetcher).toHaveBeenCalledTimes(1);
  });

  it('should toggle favorites in localStorage without backend writes', () => {
    const url = 'https://firebasestorage.googleapis.com/v0/b/ram-port.appspot.com/o/home%2Fcards%2FIMG2.jpeg?alt=media';
    expect(service.getFavorites().has(url)).toBe(false);

    const added = service.toggleFavorite(url);
    expect(added).toBe(true);
    expect(service.getFavorites().has(url)).toBe(true);

    const removed = service.toggleFavorite(url);
    expect(removed).toBe(false);
    expect(service.getFavorites().has(url)).toBe(false);
  });
});
