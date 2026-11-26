import type { ArtworkPeriod } from "./ArtworkPeriod";
import type { ArtworkSort } from "./ArtworkSort";
import type { QuickFilterValues } from "./QuickFilter";

// Everything the user can choose in the catalogue. The values are kept in the
// URL, so a search can be shared, bookmarked and restored with the back button.
export type CatalogueFilters = {
  search: string;
  artists: string[];
  origins: string[];
  artPeriods: string[];
  sort?: ArtworkSort;
  period?: ArtworkPeriod;
  dateFrom?: number;
  dateTo?: number;
};

export type CatalogueFilterActions = {
  onSearch: (value: string) => void;
  onArtistChange: (value: string[]) => void;
  onOriginChange: (value: string[]) => void;
  onArtPeriodChange: (value: string[]) => void;
  onSortChange: (value: ArtworkSort | undefined) => void;
  onPeriodChange: (value: ArtworkPeriod | undefined) => void;
  onDateRangeChange: (from: number | undefined, to: number | undefined) => void;
  onApplyFilters: (values: QuickFilterValues) => void;
  onReset: () => void;
};
