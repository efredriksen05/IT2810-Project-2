import { gql, type TypedDocumentNode } from "@apollo/client";
import { useQuery } from "@apollo/client/react";

export type ArtworkFacetOption = {
  value: string;
  count: number;
};

export type ArtworkFacetOptions = {
  artists: ArtworkFacetOption[];
  countries: ArtworkFacetOption[];
  cultures: ArtworkFacetOption[];
  artPeriods: ArtworkFacetOption[];
  periods: ArtworkFacetOption[];
};

type ArtworkFacetFilters = {
  search: string;
  artistSearch: string;
  artists: string[];
  countries: string[];
  cultures: string[];
  artPeriods: string[];
  period: string | undefined;
  dateFrom: number | undefined;
  dateTo: number | undefined;
};

type ArtworkFacetsData = {
  artworkFilterOptions: ArtworkFacetOptions;
};

type ArtworkFacetsVariables = ArtworkFacetFilters;

const emptyOptions: ArtworkFacetOptions = {
  artists: [],
  countries: [],
  cultures: [],
  artPeriods: [],
  periods: [],
};

const GET_ARTWORK_FACETS: TypedDocumentNode<
  ArtworkFacetsData,
  ArtworkFacetsVariables
> = gql`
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
      artists {
        value
        count
      }
      countries {
        value
        count
      }
      cultures {
        value
        count
      }
      artPeriods {
        value
        count
      }
      periods {
        value
        count
      }
    }
  }
`;

export function useArtworkFacets(filters: ArtworkFacetFilters, enabled = true) {
  const { data, previousData, loading, error } = useQuery(GET_ARTWORK_FACETS, {
    variables: {
      search: filters.search,
      artistSearch: filters.artistSearch,
      artists: filters.artists,
      countries: filters.countries,
      cultures: filters.cultures,
      artPeriods: filters.artPeriods,
      period: filters.period,
      dateFrom: filters.dateFrom,
      dateTo: filters.dateTo,
    },
    skip: !enabled,
    fetchPolicy: "cache-first",
    notifyOnNetworkStatusChange: true,
  });

  // Keep the previous options while new ones load, so filters do not empty out.
  return {
    options: enabled
      ? ((data ?? previousData)?.artworkFilterOptions ?? emptyOptions)
      : emptyOptions,
    loading: enabled && loading,
    error: enabled ? (error?.message ?? "") : "",
  };
}
