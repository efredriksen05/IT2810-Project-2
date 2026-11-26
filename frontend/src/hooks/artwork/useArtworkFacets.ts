import { gql, type TypedDocumentNode } from "@apollo/client";
import { useQuery } from "@apollo/client/react";
import type {
  ArtworkFacetFilters,
  ArtworkFacetOptions,
} from "../../types/ArtworkFacets";

type ArtworkFacetsData = {
  artworkFilterOptions: ArtworkFacetOptions;
};

type ArtworkFacetsVariables = ArtworkFacetFilters;

const emptyOptions: ArtworkFacetOptions = {
  artists: [],
  origins: [],
  artPeriods: [],
  periods: [],
  yearBounds: null,
};

const GET_ARTWORK_FACETS: TypedDocumentNode<
  ArtworkFacetsData,
  ArtworkFacetsVariables
> = gql`
  query ArtworkFilterOptions(
    $search: String
    $artistSearch: String
    $artists: [String!]
    $origins: [String!]
    $artPeriods: [String!]
    $period: ArtworkPeriod
    $dateFrom: Int
    $dateTo: Int
  ) {
    artworkFilterOptions(
      search: $search
      artistSearch: $artistSearch
      artists: $artists
      origins: $origins
      artPeriods: $artPeriods
      period: $period
      dateFrom: $dateFrom
      dateTo: $dateTo
    ) {
      artists {
        value
        count
      }
      origins {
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
      yearBounds {
        minYear
        maxYear
      }
    }
  }
`;

// Fetches the options and counts for every filter, based on the other filters
// that are selected. Nothing is fetched while the filter panel is closed.
export function useArtworkFacets(filters: ArtworkFacetFilters, enabled = true) {
  const { data, previousData, loading, error } = useQuery(GET_ARTWORK_FACETS, {
    variables: {
      search: filters.search,
      artistSearch: filters.artistSearch,
      artists: filters.artists,
      origins: filters.origins,
      artPeriods: filters.artPeriods,
      period: filters.period,
      dateFrom: filters.dateFrom,
      dateTo: filters.dateTo,
    },
    skip: !enabled,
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
