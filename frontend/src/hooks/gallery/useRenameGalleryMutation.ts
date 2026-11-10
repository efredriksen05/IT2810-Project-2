import { useState } from "react";
import { useAuthStore } from "../../store/authStore";
import type { Gallery } from "../../types/Gallery";

type RenameGalleryResponse = {
  data?: {
    renameGallery: Gallery;
  };
  errors?: { message: string }[];
};

export function useRenameGalleryMutation() {
  const token = useAuthStore((state) => state.token);

  const [renaming, setRenaming] = useState(false);
  const [error, setError] = useState("");

  async function renameGallery(
    galleryId: string,
    title: string,
  ): Promise<Gallery | null> {
    setRenaming(true);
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
            mutation RenameGallery($galleryId: ID!, $title: String!) {
              renameGallery(galleryId: $galleryId, title: $title) {
                id
                userId
                title
                artworkIds
              }
            }
          `,
          variables: { galleryId, title },
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const result = (await response.json()) as RenameGalleryResponse;

      if (result.errors?.length) {
        throw new Error(result.errors[0].message);
      }

      if (!result.data?.renameGallery) {
        throw new Error("Could not rename gallery");
      }

      return result.data.renameGallery;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not rename gallery");
      return null;
    } finally {
      setRenaming(false);
    }
  }

  return { renameGallery, renaming, error };
}
