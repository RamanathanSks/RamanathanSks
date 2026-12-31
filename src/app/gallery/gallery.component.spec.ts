import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { of } from 'rxjs';
import { ImageserviceService } from '../imageservice.service';
import { StorageManifest } from '../Model/interface';
import { GalleryComponent, PhotoDialog } from './gallery.component';

describe('GalleryComponent', () => {
  let component: GalleryComponent;
  let fixture: ComponentFixture<GalleryComponent>;
  let mockImageService: {
    feedbackNotify: boolean;
    getManifest$: ReturnType<typeof vi.fn>;
    preloadImages: ReturnType<typeof vi.fn>;
    getFavorites: ReturnType<typeof vi.fn>;
    toggleFavorite: ReturnType<typeof vi.fn>;
    openSnackBar: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    const mockManifest: StorageManifest = {
      home: [{ url: 'https://example.com/h1.jpg' }],
      carousel: [{ url: 'https://example.com/c1.jpg' }],
      cards: [
        {
          id: 'home/cards/IMG1.jpeg',
          url: 'https://example.com/card1.jpg',
          likeCnt: 4,
          des: 'IMG1',
          color: 'none',
        },
      ],
      images: [{ url: 'https://example.com/i1.jpg' }],
      tiles: [{ url: 'https://example.com/t1.jpg' }],
      assets: {},
    };

    mockImageService = {
      feedbackNotify: true,
      getManifest$: vi.fn().mockReturnValue(of(mockManifest)),
      preloadImages: vi.fn(),
      getFavorites: vi.fn().mockReturnValue(new Set<string>()),
      toggleFavorite: vi.fn().mockReturnValue(true),
      openSnackBar: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [MatDialogModule],
      declarations: [GalleryComponent],
      providers: [{ provide: ImageserviceService, useValue: mockImageService }],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(GalleryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and load all gallery sections from a single Storage manifest call', () => {
    expect(component).toBeTruthy();
    expect(mockImageService.getManifest$).toHaveBeenCalledTimes(1);
    expect(mockImageService.preloadImages).toHaveBeenCalledTimes(1);
    expect(component.carouselImgList.length).toBe(1);
    expect(component.cardsimgList.length).toBe(1);
    expect(component.topBackgroundImages).toEqual(['https://example.com/h1.jpg']);
    expect(component.imageList.length).toBe(1);
    expect(component.tilesImgList.length).toBe(1);
    expect(component.isLoading()).toBe(false);
  });

  it('should toggle favorite state locally without backend writes', () => {
    component.changeColor('https://example.com/card1.jpg');
    expect(mockImageService.toggleFavorite).toHaveBeenCalledWith('https://example.com/card1.jpg');
    expect(component.cardsimgList[0].color).toBe('warn');
    expect(component.cardsimgList[0].likeCnt).toBe(5);
  });

  it('should filter gallery sections including favorites tab', () => {
    expect(component.activeTab()).toBe('all');
    expect(component.showSection('stories')).toBe(true);
    expect(component.showSection('frames')).toBe(true);
    expect(component.showSection('moments')).toBe(true);

    component.setActiveTab('frames');
    expect(component.showSection('stories')).toBe(false);
    expect(component.showSection('frames')).toBe(true);
    expect(component.showSection('moments')).toBe(false);

    component.setActiveTab('favorites');
    expect(component.displayedStories.length).toBe(0);
    component.changeColor('https://example.com/card1.jpg');
    expect(component.displayedStories.length).toBe(1);
    expect(component.favoriteCount).toBe(1);
  });

  it('should navigate PhotoDialog on horizontal swipe and close on swipe down', () => {
    const dialogRef = { close: vi.fn() } as unknown as MatDialogRef<PhotoDialog>;
    const dialog = new PhotoDialog(
      dialogRef,
      {
        images: [{ url: 'https://example.com/1.jpg' }, { url: 'https://example.com/2.jpg' }],
        index: 0,
      },
      mockImageService as unknown as ImageserviceService,
    );

    dialog.onTouchStart({ changedTouches: [{ clientX: 200, clientY: 100 }] } as unknown as TouchEvent);
    dialog.onTouchEnd({ changedTouches: [{ clientX: 120, clientY: 105 }] } as unknown as TouchEvent);
    expect(dialog.currentIndex).toBe(1);

    dialog.onTouchStart({ changedTouches: [{ clientX: 100, clientY: 100 }] } as unknown as TouchEvent);
    dialog.onTouchEnd({ changedTouches: [{ clientX: 190, clientY: 102 }] } as unknown as TouchEvent);
    expect(dialog.currentIndex).toBe(0);

    dialog.onTouchStart({ changedTouches: [{ clientX: 150, clientY: 100 }] } as unknown as TouchEvent);
    dialog.onTouchEnd({ changedTouches: [{ clientX: 155, clientY: 220 }] } as unknown as TouchEvent);
    expect(dialogRef.close).toHaveBeenCalledTimes(1);
  });
});
