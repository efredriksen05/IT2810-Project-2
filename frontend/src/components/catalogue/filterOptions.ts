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

// Short text for the chosen sort order, or nothing for the default order.
export function sortSummary(sort: ArtworkSort | undefined) {
  return sort
    ? sortOptions.find((option) => option.value === sort)?.label
    : undefined;
}

// Short text for the chosen time period or year range, or nothing for any time.
export function timeSummary(
  period: ArtworkPeriod | undefined,
  dateFrom: number | undefined,
  dateTo: number | undefined,
) {
  if (period) {
    return periodOptions.find((option) => option.value === period)?.label;
  }
  if (dateFrom !== undefined && dateTo !== undefined) {
    return `${dateFrom}–${dateTo}`;
  }
  if (dateFrom !== undefined) return `From ${dateFrom}`;
  if (dateTo !== undefined) return `Until ${dateTo}`;
  return undefined;
}
