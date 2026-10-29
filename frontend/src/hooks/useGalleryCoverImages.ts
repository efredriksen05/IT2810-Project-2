import { useEffect, useState } from "react";
import type { Gallery } from "../types/Gallery";

type ArtworkResponse = {
  data?: {
    artwork: {
      image_url?: string | null;
    } | null;
  };
  errors?: { message: string }[];
};

export function useGalleryCoverImages(galleries: Gallery[]) {
  const [coverImages, setCoverImages] = useState<Record<string, string>>({});

  useEffect(() => {
    async function fetchCoverImages() {
      const images: Record<string, string> = {};

      await Promise.all(
        galleries.map(async (gallery) => {
          const firstArtworkId = gallery.artworkIds[0];

          if (!firstArtworkId) {
            return;
          }

          const query = `
            query GetArtwork($id: Int!) {
              artwork(id: $id) {
                image_url
              }
            }
          `;

          try {
            const response = await fetch("/graphql", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                query,
                variables: {
                  id: firstArtworkId,
                },
              }),
            });

            if (!response.ok) {
              throw new Error("Could not fetch gallery cover image");
            }

            const result = (await response.json()) as ArtworkResponse;

            if (result.errors?.length) {
              throw new Error(result.errors[0].message);
            }

            const imageUrl = result.data?.artwork?.image_url;

            if (imageUrl) {
              images[gallery.id] = imageUrl;
            }
          } catch (error) {
            console.error(
              `Could not fetch cover image for gallery ${gallery.id}:`,
              error,
            );
          }
        }),
      );

      setCoverImages(images);
    }

    if (galleries.length === 0) {
      return;
    }

    void fetchCoverImages();
  }, [galleries]);

  return coverImages;
}