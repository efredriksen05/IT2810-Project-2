export type Artwork = {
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
