import { TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { RouterModule } from '@angular/router';
import { MatMenuModule } from '@angular/material/menu';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatBottomSheetModule } from '@angular/material/bottom-sheet';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatRippleModule } from '@angular/material/core';
import { of } from 'rxjs';
import { AppComponent, barcodeDialog } from './app.component';

describe('AppComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        RouterModule.forRoot([]),
        MatMenuModule,
        MatSidenavModule,
        MatToolbarModule,
        MatIconModule,
        MatListModule,
        MatSnackBarModule,
        MatDialogModule,
        MatBottomSheetModule,
        MatTooltipModule,
        MatRippleModule,
      ],
      declarations: [AppComponent],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it(`should have title 'Ramanathan'`, () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app.title).toEqual('Ramanathan');
  });

  it('should open barcodeDialog with custom glassmorphic modal options', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    const dialog = TestBed.inject(MatDialog);
    const openSpy = vi
      .spyOn(dialog, 'open')
      .mockReturnValue({ afterClosed: () => of(undefined) } as never);

    app.openbarcode();

    expect(openSpy).toHaveBeenCalledWith(barcodeDialog, {
      panelClass: 'custom-qr-dialog',
      backdropClass: 'custom-qr-backdrop',
      width: '340px',
      maxWidth: '92vw',
    });
  });

  it('should block contextmenu only on IMG elements', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;

    const imgEvent = {
      target: { tagName: 'IMG' },
      preventDefault: vi.fn(),
    } as unknown as Event;
    app.onRightClick(imgEvent);
    expect(imgEvent.preventDefault).toHaveBeenCalledTimes(1);

    const linkEvent = {
      target: { tagName: 'A' },
      preventDefault: vi.fn(),
    } as unknown as Event;
    app.onRightClick(linkEvent);
    expect(linkEvent.preventDefault).not.toHaveBeenCalled();
  });
});
