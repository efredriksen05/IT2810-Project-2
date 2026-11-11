import { gql, type TypedDocumentNode } from "@apollo/client";
import { useMutation } from "@apollo/client/react";
import { useState } from "react";
import { useAuthStore } from "../../store/authStore";
import type { Gallery } from "../../types/Gallery";

type AddArtworkData = {
  addArtworkToGallery: Gallery;
};

type AddArtworkVariables = {
  galleryId: string;
  artworkId: number;
};

const ADD_ARTWORK: TypedDocumentNode<AddArtworkData, AddArtworkVariables> = gql`
  mutation AddArtworkToGallery($galleryId: ID!, $artworkId: Int!) {
    addArtworkToGallery(galleryId: $galleryId, artworkId: $artworkId) {
      id
      userId
      title
      artworkIds
    }
  }
`;

// Add an artwork to a gallery and invalidate cached gallery details
export function useAddArtworkToGallery() {
  const token = useAuthStore((state) => state.token);
  const [error, setError] = useState("");

  const [addArtworkMutation, { loading: adding }] = useMutation(ADD_ARTWORK, {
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

  async function addArtwork(
    galleryId: string,
    artworkId: number,
  ): Promise<Gallery | null> {
    setError("");

    try {
      if (!token) {
        throw new Error("You must be logged in");
      }

      const { data } = await addArtworkMutation({
        variables: { galleryId, artworkId },
      });

      if (!data?.addArtworkToGallery) {
        throw new Error("Could not add artwork to gallery");
      }

      return data.addArtworkToGallery;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not add artwork to gallery",
      );

      return null;
    }
  }

  return { addArtwork, adding, error };
}
