export type ArtworkFilters = {
  search?: string;
  artists?: string[];
  countries?: string[];
  cultures?: string[];
  artPeriods?: string[];
  period?:
    "BEFORE_1500" | "YEARS_1500_1799" | "YEARS_1800_1899" | "YEARS_1900_PLUS";
  dateFrom?: number;
  dateTo?: number;
};

export type FilteredArtwork = {
  id: number;
  title: string;
  artist_display: string | null;
  date_start: number | null;
  date_end: number | null;
  country: string | null;
  culture: string | null;
  period: string | null;
};

export type FacetOption = { value: string; count: number };
export type ArtworkFacets = {
  artists: FacetOption[];
  countries: FacetOption[];
  cultures: FacetOption[];
  artPeriods: FacetOption[];
  periods: FacetOption[];
};

async function queryApi<T>(
  query: string,
  variables: Record<string, unknown> = {},
) {
  const response = await fetch("http://127.0.0.1:3001/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
  });

  if (!response.ok)
    throw new Error(`GraphQL request failed: HTTP ${response.status}`);

  const result = await response.json();
  if (result.errors?.length) {
    throw new Error(
      result.errors
        .map((error: { message: string }) => error.message)
        .join("; "),
    );
  }

  return result.data as T;
}

export async function fetchFilteredArtworks(
  filters: ArtworkFilters = {},
  limit = 100,
  offset = 0,
) {
  const data = await queryApi<{
    artworks: { totalCount: number; artworks: FilteredArtwork[] };
  }>(
    `
      query FilterArtworks(
        $search: String
        $artists: [String!]
        $countries: [String!]
        $cultures: [String!]
        $artPeriods: [String!]
        $period: ArtworkPeriod
        $dateFrom: Int
        $dateTo: Int
        $limit: Int!
        $offset: Int!
      ) {
        artworks(
          search: $search
          artists: $artists
          countries: $countries
          cultures: $cultures
          artPeriods: $artPeriods
          period: $period
          dateFrom: $dateFrom
          dateTo: $dateTo
          limit: $limit
          offset: $offset
        ) {
          totalCount
          artworks {
            id
            title
            artist_display
            date_start
            date_end
            country
            culture
            period
          }
        }
      }
    `,
    { ...filters, limit, offset },
  );

  return data.artworks;
}

export async function fetchArtworkFacets(
  filters: ArtworkFilters = {},
  artistSearch = "",
) {
  const data = await queryApi<{ artworkFilterOptions: ArtworkFacets }>(
    `
      query ArtworkFilterOptions(
        $search: String
        $artistSearch: String
        $artists: [String!]
        $countries: [String!]
        $cultures: [String!]
        $artPeriods: [String!]
        $period: ArtworkPeriod
        $dateFrom: Int
        $dateTo: Int
      ) {
        artworkFilterOptions(
          search: $search
          artistSearch: $artistSearch
          artists: $artists
          countries: $countries
          cultures: $cultures
          artPeriods: $artPeriods
          period: $period
          dateFrom: $dateFrom
          dateTo: $dateTo
        ) {
          artists { value count }
          countries { value count }
          cultures { value count }
          artPeriods { value count }
          periods { value count }
        }
      }
    `,
    { ...filters, artistSearch },
  );

  return data.artworkFilterOptions;
}

export async function fetchArtists(search?: string, limit = 5, offset = 0) {
  const data = await queryApi<{ artists: string[] }>(
    `
      query ArtistOptions($search: String, $limit: Int!, $offset: Int!) {
        artists(search: $search, limit: $limit, offset: $offset)
      }
    `,
    { search, limit, offset },
  );

  return data.artists;
}
