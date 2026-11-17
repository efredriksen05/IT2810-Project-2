import type { ObjectId } from "mongodb";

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
