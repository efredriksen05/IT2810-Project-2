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

export function useArtwork(id: number) {
  const { data, loading, error } = useQuery(GET_ARTWORK, {
    variables: { id },
    fetchPolicy: "cache-first",
  });

  return {
    artwork: data?.artwork ?? null,
    loading,
    error: error?.message ?? "",
  };
}
