export type ArtworkSort =
  | "TITLE_ASC"
  | "TITLE_DESC"
  | "ARTIST_ASC"
  | "ARTIST_DESC"
  | "YEAR_ASC"
  | "YEAR_DESC"
  | null;

export type ArtworkPeriod =
  | "BEFORE_1500"
  | "YEARS_1500_1799"
  | "YEARS_1800_1899"
  | "YEARS_1900_PLUS"
  | null;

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
  // Country and culture values the selected origins cover, set by the queries
  originValues?: string[];
  artPeriods?: string[] | null;
  period?: ArtworkPeriod;
  dateFrom?: number | null;
  dateTo?: number | null;
};

// Defines the filter categories that can be excluded
export type ArtworkFacet =
  "artists" | "countries" | "cultures" | "origins" | "artPeriods" | "time";

// Combines artwork filters with pagination and sorting options
export type ArtworkQueryArgs = ArtworkFacetFilters & {
  limit: number;
  offset: number;
  sort?: ArtworkSort;
};
