import { gql, type TypedDocumentNode } from "@apollo/client";
import { useQuery } from "@apollo/client/react";

type YearBounds = { minYear: number; maxYear: number };
const GET_ARTWORK_YEAR_BOUNDS: TypedDocumentNode<{
  artworkYearBounds: YearBounds | null;
}> = gql`
  query GetArtworkYearBounds {
    artworkYearBounds {
      minYear
      maxYear
    }
  }
`;

export function useArtworkYearBounds() {
  const { data, loading, error } = useQuery(GET_ARTWORK_YEAR_BOUNDS, {
    fetchPolicy: "cache-first",
  });
  return {
    bounds: data?.artworkYearBounds ?? null,
    loading,
    error: error?.message ?? "",
  };
}
