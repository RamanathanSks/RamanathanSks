export interface ImageItem {
  url: string;
  name?: string;
}

export type GALLERY = ImageItem;
export type HOME = ImageItem;
export type IMAGELST = ImageItem;
export type TILES = ImageItem;

export interface CARDS {
  id?: string;
  url: string;
  likeCnt: number;
  des: string;
  tooltip?: string;
  color: string;
}

export interface StorageObjectItem {
  name: string;
  bucket?: string;
}

export interface StorageManifest {
  home: HOME[];
  carousel: GALLERY[];
  cards: CARDS[];
  images: IMAGELST[];
  tiles: TILES[];
  assets: {
    profile?: string;
    aboutBw?: string;
    aboutColor?: string;
    logo?: string;
    barcode?: string;
  };
}
