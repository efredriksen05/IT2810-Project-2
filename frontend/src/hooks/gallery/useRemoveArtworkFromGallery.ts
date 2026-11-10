import { useState } from "react";
import { useAuthStore } from "../../store/authStore";
import type { Gallery } from "../../types/Gallery";

type RemoveArtworkResponse = {
  data?: {
    removeArtworkFromGallery: Gallery;
  };
  errors?: { message: string }[];
};

export function useRemoveArtworkFromGallery() {
  const token = useAuthStore((state) => state.token);

  const [removingId, setRemovingId] = useState<number | null>(null);
  const [error, setError] = useState("");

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

      const response = await fetch(`${import.meta.env.BASE_URL}graphql`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          query: `
            mutation RemoveArtwork($galleryId: ID!, $artworkId: Int!) {
              removeArtworkFromGallery(
                galleryId: $galleryId
                artworkId: $artworkId
              ) {
                id
                userId
                title
                artworkIds
              }
            }
          `,
          variables: { galleryId, artworkId },
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const result = (await response.json()) as RemoveArtworkResponse;

      if (result.errors?.length) {
        throw new Error(result.errors[0].message);
      }

      if (!result.data?.removeArtworkFromGallery) {
        throw new Error("Could not remove artwork");
      }

      return result.data.removeArtworkFromGallery;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove artwork");
      return null;
    } finally {
      setRemovingId(null);
    }
  }

  return { removeArtwork, removingId, error };
}
