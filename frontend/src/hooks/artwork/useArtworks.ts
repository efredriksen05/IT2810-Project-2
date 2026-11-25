import { gql, type TypedDocumentNode } from "@apollo/client";
import { useQuery } from "@apollo/client/react";
import type { Artwork } from "../../types/Artwork";
import type { ArtworkSort } from "../../types/ArtworkSort";
import type { ArtworkPeriod } from "../../types/ArtworkPeriod";

type ArtworksData = {
  artworks: {
    totalCount: number;
    artworks: Artwork[];
  };
};

type ArtworksVariables = {
  limit: number;
  offset: number;
  search: string;
  artists: string[];
  countries: string[];
  cultures: string[];
  artPeriods: string[];
  sort?: ArtworkSort;
  period?: ArtworkPeriod;
  dateFrom?: number;
  dateTo?: number;
};

const GET_ARTWORKS: TypedDocumentNode<ArtworksData, ArtworksVariables> = gql`
  query GetArtworks(
    $limit: Int!
    $offset: Int!
    $search: String
    $artists: [String!]
    $countries: [String!]
    $cultures: [String!]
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
      countries: $countries
      cultures: $cultures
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

export function useArtworks(
  page: number,
  pageSize = 12,
  search = "",
  artists: string[] = [],
  countries: string[] = [],
  cultures: string[] = [],
  artPeriods: string[] = [],
  sort?: ArtworkSort,
  period?: ArtworkPeriod,
  dateFrom?: number,
  dateTo?: number,
) {
  const { data, previousData, loading, error } = useQuery(GET_ARTWORKS, {
    variables: {
      limit: pageSize,
      offset: (page - 1) * pageSize,
      search,
      artists,
      countries,
      cultures,
      artPeriods,
      sort,
      period,
      dateFrom,
      dateTo,
    },
    fetchPolicy: "cache-first",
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
