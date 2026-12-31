import { Component, EventEmitter, HostListener, OnDestroy, OnInit, Output } from '@angular/core';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { getWindow } from './window';
import { fromEvent, merge, Subscription } from 'rxjs';
import { map } from 'rxjs/operators';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { MatBottomSheet, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { environment } from 'src/environments/environment.prod';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
  standalone: false,
})
export class AppComponent implements OnInit, OnDestroy {
  title = 'Ramanathan';
  status = '';
  @Output() stateChange = new EventEmitter<string>();
  currentUrl = '/';
  isLogoLoaded = false;
  logoUrl = environment.IMAGES.LOGO;

  githuburl: string;
  codeurl: string;
  issueurl: string;
  instagramurl: string;
  facebookurl: string;
  twitterurl: string;
  fhpixurl: string;
  private connectivitySub?: Subscription;

  constructor(
    private _bottomSheet: MatBottomSheet,
    public dialog: MatDialog,
    private route: Router,
    private _snackBar: MatSnackBar,
  ) {
    this.githuburl = environment.GITHUB_URL;
    this.codeurl = environment.CODE_URL;
    this.issueurl = environment.ISSUE_URL;
    this.instagramurl = environment.INSTAGRAM_URL;
    this.facebookurl = environment.FACEBOOK_URL;
    this.fhpixurl = environment.FHPIX_URL;
    this.twitterurl = environment.TWITTER_URL;
  }

  onLogoLoad(): void {
    this.isLogoLoaded = true;
  }

  Connect(): void {
    this._bottomSheet.open(BottomSheet, {
      panelClass: 'custom-bottom-sheet',
    });
  }

  ngOnInit(): void {
    const { onLine } = getWindow().navigator;
    this.status = onLine ? 'online' : 'offline';

    this.stateChange.emit(this.status);
    this.connectivitySub = merge(
      fromEvent<Event>(getWindow(), 'online'),
      fromEvent<Event>(getWindow(), 'offline'),
    )
      .pipe(map((x) => x.type))
      .subscribe((res) => {
        this.status = res;
        this.stateChange.emit(res);
        if (res === 'offline') {
          this.currentUrl = this.route.url || '/';
          this.route.navigateByUrl('b2ZmbGluZQ');
        }
        if (res === 'online') {
          this.route.navigateByUrl(this.currentUrl || '/');
        }
      });
  }

  ngOnDestroy(): void {
    this.connectivitySub?.unsubscribe();
  }

  offsetFlag = true;
  @HostListener('window:scroll')
  getScrollHeight(): void {
    if (window.pageYOffset > 2500) this.offsetFlag = false;
    else this.offsetFlag = true;
  }

  @HostListener('contextmenu', ['$event'])
  onRightClick(event: Event): void {
    const target = event.target as HTMLElement | null;
    if (target?.tagName === 'IMG') {
      this.openSnackBar('Image download disabled ⛔');
      event.preventDefault();
    }
  }

  gotop(): void {
    window.scroll(0, 0);
  }

  openbarcode(): void {
    const bardialog = this.dialog.open(barcodeDialog, {
      panelClass: 'custom-qr-dialog',
      backdropClass: 'custom-qr-backdrop',
      width: '340px',
      maxWidth: '92vw',
    });

    bardialog.afterClosed().subscribe();
  }

  openSnackBar(message: string): void {
    this._snackBar.open(message, '', {
      duration: 1000,
    });
  }
}

@Component({
  selector: 'barcode',
  templateUrl: './barcodeDialog.html',
  styles: [
    `
      .qr-card {
        background: rgba(16, 16, 18, 0.94);
        backdrop-filter: blur(24px);
        -webkit-backdrop-filter: blur(24px);
        border: 1px solid rgba(255, 255, 255, 0.12);
        border-radius: 28px;
        padding: 20px;
        color: #fff;
        font-family: 'Outfit', sans-serif;
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.65);
        animation: fluidReveal 320ms var(--ease-fluid, cubic-bezier(0.22, 1, 0.36, 1)) both;
      }

      .qr-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 18px;
      }

      .qr-brand {
        display: flex;
        align-items: center;
        gap: 12px;
        min-width: 0;
      }

      .ig-badge {
        width: 40px;
        height: 40px;
        border-radius: 12px;
        background: linear-gradient(135deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        box-shadow: 0 6px 18px rgba(220, 39, 67, 0.35);
      }

      .ig-badge img {
        width: 22px;
        height: 22px;
        object-fit: contain;
      }

      .qr-identity {
        display: flex;
        flex-direction: column;
        min-width: 0;
      }

      .qr-handle {
        margin: 0;
        font-size: 1rem;
        font-weight: 600;
        color: #fff;
        letter-spacing: -0.2px;
        line-height: 1.2;
      }

      .qr-subtitle {
        font-family: 'Plus Jakarta Sans', sans-serif;
        font-size: 0.74rem;
        color: #999;
        margin-top: 2px;
      }

      .qr-close-btn {
        width: 34px;
        height: 34px;
        border-radius: 50%;
        border: 1px solid rgba(255, 255, 255, 0.1);
        background: rgba(255, 255, 255, 0.06);
        color: #bbb;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        flex-shrink: 0;
        padding: 0;
        transition:
          background-color 180ms ease,
          color 180ms ease,
          transform 180ms cubic-bezier(0.22, 1, 0.36, 1);
      }

      .qr-close-btn mat-icon {
        font-size: 18px;
        width: 18px;
        height: 18px;
      }

      .qr-close-btn:hover {
        background: rgba(255, 255, 255, 0.14);
        color: #fff;
      }

      .qr-close-btn:active {
        transform: scale(0.92);
      }

      .qr-frame-outer {
        padding: 2px;
        border-radius: 22px;
        background: linear-gradient(
          135deg,
          rgba(240, 148, 51, 0.75),
          rgba(220, 39, 67, 0.75),
          rgba(188, 24, 136, 0.75)
        );
        box-shadow: 0 12px 32px rgba(220, 39, 67, 0.18);
        width: fit-content;
        margin: 0 auto 14px;
      }

      .barcode-link {
        outline: none;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 224px;
        height: 224px;
        padding: 12px;
        background: #fff;
        border-radius: 20px;
        overflow: hidden;
        box-sizing: border-box;
      }

      .barcode-link img {
        width: 100%;
        height: 100%;
        object-fit: contain;
        cursor: pointer;
        opacity: 0;
        transition: opacity 0.35s ease;
      }

      .barcode-link img.loaded {
        opacity: 1;
      }

      .barcode-hint {
        text-align: center;
        font-family: 'Plus Jakarta Sans', sans-serif;
        font-size: 0.78rem;
        color: #888;
        margin: 0 0 16px;
      }

      .qr-actions {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }

      .qr-btn-primary,
      .qr-btn-secondary {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        width: 100%;
        padding: 12px 16px;
        border-radius: 14px;
        font-family: 'Outfit', sans-serif;
        font-size: 0.92rem;
        font-weight: 600;
        text-decoration: none;
        cursor: pointer;
        box-sizing: border-box;
        transition:
          transform 220ms cubic-bezier(0.22, 1, 0.36, 1),
          background-color 180ms ease,
          border-color 180ms ease;
      }

      .qr-btn-primary {
        background: #fff;
        color: #000;
        border: none;
      }

      .qr-btn-primary:hover {
        transform: translateY(-1px);
      }

      .qr-btn-primary:active {
        transform: scale(0.98);
      }

      .qr-btn-secondary {
        background: rgba(255, 255, 255, 0.06);
        color: #e5e5e5;
        border: 1px solid rgba(255, 255, 255, 0.12);
      }

      .qr-btn-secondary:hover {
        background: rgba(255, 255, 255, 0.11);
        border-color: rgba(255, 255, 255, 0.22);
      }

      .qr-btn-secondary:active {
        transform: scale(0.98);
      }

      .qr-btn-primary mat-icon,
      .qr-btn-secondary mat-icon {
        font-size: 18px;
        width: 18px;
        height: 18px;
      }
    `,
  ],
  standalone: false,
})
export class barcodeDialog {
  instagramurl: string;
  barcodeImgUrl: string;
  handle = '@ramanathan_sks';
  isBarcodeLoaded = false;
  copied = false;

  constructor(
    private dialogRef: MatDialogRef<barcodeDialog>,
    private _snackBar: MatSnackBar,
  ) {
    this.instagramurl = environment.INSTAGRAM_URL;
    this.barcodeImgUrl = environment.IMAGES.INSTA_BARCODE;
  }

  onBarcodeLoad(): void {
    this.isBarcodeLoaded = true;
  }

  close(): void {
    this.dialogRef.close();
  }

  copyHandle(): void {
    navigator.clipboard?.writeText(this.handle).catch(() => {});
    this.copied = true;
    this._snackBar.open(`Copied ${this.handle}`, '', { duration: 1500 });
    setTimeout(() => {
      this.copied = false;
    }, 1800);
  }
}

@Component({
  selector: 'bottom-sheet',
  templateUrl: './bottom-sheet.html',
  styles: [
    `
      .bottom-sheet-container {
        background: #0d0d0d;
        color: white;
        padding: 24px 16px 16px;
        font-family: 'Outfit', sans-serif;
        border-top: 1px solid rgba(255, 255, 255, 0.1);
        border-top-left-radius: 38px;
        border-top-right-radius: 38px;
      }

      .header {
        margin-bottom: 16px;
        padding: 0 4px;
      }

      .title {
        font-size: 1.25rem;
        font-weight: 600;
        margin: 0;
        color: #fff;
        letter-spacing: -0.5px;
      }

      .subtitle {
        font-size: 0.8rem;
        color: #888;
        margin-top: 2px;
        font-weight: 400;
      }

      .connect-item {
        display: block !important;
        height: auto !important;
        padding: 8px 12px !important;
        margin-bottom: 8px !important;
        border-radius: 12px !important;
        background: rgba(255, 255, 255, 0.05) !important;
        border: 1px solid rgba(255, 255, 255, 0.05) !important;
        transition: all 0.2s ease-in-out !important;
      }

      .connect-item:hover {
        background: rgba(255, 255, 255, 0.1) !important;
        transform: scale(1.01);
        border-color: rgba(255, 255, 255, 0.1) !important;
      }

      .item-content {
        display: flex;
        align-items: center;
        width: 100%;
      }

      .icon-container {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 38px;
        height: 38px;
        border-radius: 10px;
        margin-right: 12px;
        flex-shrink: 0;
      }

      .icon-container img {
        width: 20px;
        height: 20px;
      }

      .icon-container.mail {
        background: linear-gradient(135deg, #ef4444, #991b1b);
      }

      .icon-container.linkedin {
        background: linear-gradient(135deg, #0a66c2, #004182);
      }

      .text-content {
        display: flex;
        flex-direction: column;
        flex-grow: 1;
        gap: 2px;
      }

      .label {
        font-size: 0.95rem;
        font-weight: 600;
        color: #fff;
      }

      .description {
        font-size: 0.7rem;
        color: #666;
        font-weight: 400;
      }

      .chevron {
        color: #333;
        font-size: 18px;
        width: 18px;
        height: 18px;
        transition: all 0.2s ease;
      }

      .connect-item:hover .chevron {
        color: #888;
        transform: translateX(2px);
      }
    `,
  ],
  standalone: false,
})
export class BottomSheet {
  mailLink = 'mailto:ramanathan.sks@gmail.com';
  linkedinurl: string;
  constructor(private _bottomSheetRef: MatBottomSheetRef<BottomSheet>) {
    this.linkedinurl = environment.LINKEDIN_URL;
  }
  openLink(_event?: MouseEvent): void {
    this._bottomSheetRef.dismiss();
  }
}
