import { gql, type TypedDocumentNode } from "@apollo/client";
import { useMutation } from "@apollo/client/react";
import { useState } from "react";
import { useAuthStore } from "../../store/authStore";
import type { Gallery } from "../../types/Gallery";

type RemoveArtworkData = {
  removeArtworkFromGallery: Gallery;
};

type RemoveArtworkVariables = {
  galleryId: string;
  artworkId: number;
};

const REMOVE_ARTWORK: TypedDocumentNode<
  RemoveArtworkData,
  RemoveArtworkVariables
> = gql`
  mutation RemoveArtwork($galleryId: ID!, $artworkId: Int!) {
    removeArtworkFromGallery(galleryId: $galleryId, artworkId: $artworkId) {
      id
      userId
      title
      artworkIds
    }
  }
`;

// Remove an artwork from a gallery and refresh cached gallery data
export function useRemoveArtworkFromGallery() {
  const token = useAuthStore((state) => state.token);

  const [removingId, setRemovingId] = useState<number | null>(null);
  const [error, setError] = useState("");

  const [removeArtworkMutation] = useMutation(REMOVE_ARTWORK, {
    refetchQueries: ["GetMyGalleries", "GetGallery"],
    awaitRefetchQueries: true,

    update(cache) {
      // Remove cached gallery queries, including previously visited pages.
      cache.evict({
        id: "ROOT_QUERY",
        fieldName: "gallery",
      });

      cache.gc();
    },
  });

  async function removeArtwork(
    galleryId: string,
    artworkId: number,
  ): Promise<Gallery | null> {
    setRemovingId(artworkId);
    setError("");

    try {
      if (!token) {
        throw new Error("You must be logged in");
      }

      const { data } = await removeArtworkMutation({
        variables: { galleryId, artworkId },
      });

      if (!data?.removeArtworkFromGallery) {
        throw new Error("Could not remove artwork");
      }
      return data.removeArtworkFromGallery;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove artwork");
      return null;
    } finally {
      setRemovingId(null);
    }
  }

  return { removeArtwork, removingId, error };
}
