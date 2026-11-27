import type { ArtworkYearBounds } from "./ArtworkYearBounds";
import type { CatalogueFilters } from "./CatalogueFilters";

// A value the user can pick in a filter, with the number of matching artworks
export type ArtworkFacetOption = {
  value: string;
  count: number;
};

export type ArtworkFacetOptions = {
  artists: ArtworkFacetOption[];
  origins: ArtworkFacetOption[];
  artPeriods: ArtworkFacetOption[];
  periods: ArtworkFacetOption[];
  yearBounds: ArtworkYearBounds | null;
};

// The filter options depend on every filter except the sort order, plus the
// text typed into the artist search
export type ArtworkFacetFilters = Omit<CatalogueFilters, "sort"> & {
  artistSearch: string;
};
