import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { MatDialogModule } from '@angular/material/dialog';
import { of } from 'rxjs';
import { ImageserviceService } from '../imageservice.service';
import { StorageManifest } from '../Model/interface';
import { GalleryComponent } from './gallery.component';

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
});
