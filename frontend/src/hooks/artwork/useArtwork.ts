import { gql, type TypedDocumentNode } from "@apollo/client";
import { useQuery } from "@apollo/client/react";
import type { Artwork } from "../../types/Artwork";

type ArtworkData = {
  artwork: Artwork | null;
};

type ArtworkVariables = {
  id: number;
};

const GET_ARTWORK: TypedDocumentNode<ArtworkData, ArtworkVariables> = gql`
  query GetArtwork($id: Int!) {
    artwork(id: $id) {
      id
      title
      artist_display
      date_display
      image_url
      medium
      dimensions
      country
      city
      culture
      period
    }
  }
`;

// The largest value a GraphQL Int can hold
const MAX_GRAPHQL_INT = 2_147_483_647;

// Fetches one artwork. An ID from the address that cannot be an artwork, such
// as "abc" or a decimal, is not sent to the server and counts as not found.
export function useArtwork(id: number) {
  const validId = Number.isInteger(id) && id > 0 && id <= MAX_GRAPHQL_INT;
  const { data, loading, error } = useQuery(GET_ARTWORK, {
    variables: { id },
    skip: !validId,
  });

  return {
    artwork: data?.artwork ?? null,
    loading: validId && loading,
    error: error?.message ?? "",
  };
}
