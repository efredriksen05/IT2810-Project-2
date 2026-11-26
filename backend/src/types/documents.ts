import type { ObjectId } from "mongodb";

// Values derived from an artwork's own fields so searching, filtering and
// sorting can use indexes instead of computing them in every query
export type NormalizedArtworkFields = {
  version: number;
  searchWords: string[];
  artist: string | null;
  country: string | null;
  culture: string | null;
  period: string | null;
  origins: string[];
  yearStart: number | null;
  yearEnd: number | null;
  dateUnknown: 0 | 1;
  titleSort: string;
  artistSort: string;
  artistUnknown: 0 | 1;
};

// Defines the structure of artwork documents stored in MongoDB
export type ArtworkDocument = {
  id: number;
  title: string;
  artist_display?: string | null;
  date_display?: string | null;
  date_start?: number | null;
  date_end?: number | null;
  image_url?: string | null;
  medium?: string | null;
  dimensions?: string | null;
  country?: string | null;
  city?: string | null;
  culture?: string | null;
  period?: string | null;
  normalized?: NormalizedArtworkFields;
};

// Defines the structure of user-created gallery documents
export type GalleryDocument = {
  userId: ObjectId;
  title: string;
  artworkIds: number[];
  createdAt?: Date;
};

// Defines the structure of user documents stored in MongoDB
export type UserDocument = {
  username: string;
  displayUsername?: string;
  passwordHash?: string;
  profileImage?: string | null;
  coverImage?: string | null;
  createdAt?: Date;
};
