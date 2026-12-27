import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { MatBottomSheet, MatBottomSheetModule } from '@angular/material/bottom-sheet';
import { BottomSheet } from '../app.component';
import { HomeComponent } from './home.component';

describe('HomeComponent', () => {
  let component: HomeComponent;
  let fixture: ComponentFixture<HomeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MatBottomSheetModule],
      declarations: [HomeComponent],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(HomeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render Connect and Gallery buttons without Resume', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const ctaText = compiled.querySelector('.cta-group')?.textContent ?? '';
    expect(ctaText).toContain('Connect');
    expect(ctaText).toContain('Gallery');
    expect(ctaText).not.toContain('Resume');
  });

  it('should open BottomSheet with custom-bottom-sheet class when Connect is called', () => {
    const bottomSheet = TestBed.inject(MatBottomSheet);
    const openSpy = vi.spyOn(bottomSheet, 'open').mockImplementation(() => ({}) as never);

    component.Connect();

    expect(openSpy).toHaveBeenCalledWith(BottomSheet, {
      panelClass: 'custom-bottom-sheet',
    });
  });
});
