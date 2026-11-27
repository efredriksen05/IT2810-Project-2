// Sort orders from the GraphQL ArtworkSort enum. null means the default order.
export type ArtworkSort =
  | "TITLE_ASC"
  | "TITLE_DESC"
  | "ARTIST_ASC"
  | "ARTIST_DESC"
  | "YEAR_ASC"
  | "YEAR_DESC"
  | null;

// Time periods from the GraphQL ArtworkPeriod enum
export type ArtworkPeriod =
  | "BEFORE_1500"
  | "YEARS_1500_1799"
  | "YEARS_1800_1899"
  | "YEARS_1900_PLUS"
  | null;

// The filter arguments shared by the artworks and artworkFilterOptions
// queries. The single-value fields and countries/cultures are kept for old
// links; the frontend uses artists, origins and artPeriods.
export type ArtworkFacetFilters = {
  artist?: string | null;
  country?: string | null;
  culture?: string | null;
  artPeriod?: string | null;
  search?: string | null;
  artists?: string[] | null;
  countries?: string[] | null;
  cultures?: string[] | null;
  origins?: string[] | null;
  artPeriods?: string[] | null;
  period?: ArtworkPeriod;
  dateFrom?: number | null;
  dateTo?: number | null;
};

// The filter groups that can be left out when counting the options for one
// of them
export type ArtworkFacet =
  "artists" | "countries" | "cultures" | "origins" | "artPeriods" | "time";

// Combines artwork filters with pagination and sorting options
export type ArtworkQueryArgs = ArtworkFacetFilters & {
  limit: number;
  offset: number;
  sort?: ArtworkSort;
};
