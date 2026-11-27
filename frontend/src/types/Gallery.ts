import type { Artwork } from "./Artwork";

export type Gallery = {
  id: string;
  userId: string;
  title: string;
  artworkIds: number[];
};

export type GalleryPage = {
  id: string;
  title: string;
  artworks: Artwork[];
  totalCount: number;
};

export type GalleryPreview = {
  id: string;
  title: string;
  artworkCount: number;
  coverImageUrls: string[];
};
