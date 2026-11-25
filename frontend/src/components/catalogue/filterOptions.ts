import type { ArtworkSort } from "../../types/ArtworkSort";
import type { ArtworkPeriod } from "../../types/ArtworkPeriod";

// Filters with this many options or fewer show them directly.
export const MAX_DIRECT_OPTIONS = 5;

export const sortOptions: {
  value: ArtworkSort | "";
  label: string;
}[] = [
  { value: "", label: "Default order" },
  { value: "TITLE_ASC", label: "Title: A-Z" },
  { value: "TITLE_DESC", label: "Title: Z-A" },
  { value: "ARTIST_ASC", label: "Artist: A-Z" },
  { value: "ARTIST_DESC", label: "Artist: Z-A" },
  { value: "YEAR_ASC", label: "Year: oldest first" },
  { value: "YEAR_DESC", label: "Year: newest first" },
];

export const periodOptions: { value: ArtworkPeriod | ""; label: string }[] = [
  { value: "", label: "Any time" },
  { value: "BEFORE_1500", label: "Before 1500" },
  { value: "YEARS_1500_1799", label: "1500–1799" },
  { value: "YEARS_1800_1899", label: "1800s" },
  { value: "YEARS_1900_PLUS", label: "1900 and later" },
];
