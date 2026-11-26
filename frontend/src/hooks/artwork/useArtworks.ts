import { gql, type TypedDocumentNode } from "@apollo/client";
import { useQuery } from "@apollo/client/react";
import type { Artwork } from "../../types/Artwork";
import type { CatalogueFilters } from "../../types/CatalogueFilters";
import { EMPTY_CATALOGUE_FILTERS } from "../../lib/catalogueSearchParams";

type ArtworksData = {
  artworks: {
    totalCount: number;
    artworks: Artwork[];
  };
};

type ArtworksVariables = CatalogueFilters & {
  limit: number;
  offset: number;
};

const GET_ARTWORKS: TypedDocumentNode<ArtworksData, ArtworksVariables> = gql`
  query GetArtworks(
    $limit: Int!
    $offset: Int!
    $search: String
    $artists: [String!]
    $origins: [String!]
    $artPeriods: [String!]
    $sort: ArtworkSort
    $period: ArtworkPeriod
    $dateFrom: Int
    $dateTo: Int
  ) {
    artworks(
      limit: $limit
      offset: $offset
      search: $search
      artists: $artists
      origins: $origins
      artPeriods: $artPeriods
      sort: $sort
      period: $period
      dateFrom: $dateFrom
      dateTo: $dateTo
    ) {
      totalCount
      artworks {
        id
        title
        artist_display
        image_url
      }
    }
  }
`;

// Fetches one page of artworks that match the filters
export function useArtworks(
  page: number,
  pageSize = 12,
  filters: CatalogueFilters = EMPTY_CATALOGUE_FILTERS,
) {
  const { data, previousData, loading, error } = useQuery(GET_ARTWORKS, {
    variables: {
      limit: pageSize,
      offset: (page - 1) * pageSize,
      ...filters,
    },
    notifyOnNetworkStatusChange: true,
  });

  // Keep the previous results on screen while new filters load, so the grid
  // does not collapse and make the page jump.
  const result = (data ?? previousData)?.artworks;

  return {
    artworks: result?.artworks ?? [],
    totalCount: result?.totalCount ?? 0,
    loading,
    error: error?.message ?? "",
  };
}
