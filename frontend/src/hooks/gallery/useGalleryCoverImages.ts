import { useEffect, useState } from "react";
import type { Gallery } from "../../types/Gallery";

type ArtworkResponse = {
  data?: {
    artwork: {
      image_url?: string | null;
    } | null;
  };
  errors?: { message: string }[];
};

export function useGalleryCoverImages(galleries: Gallery[]) {
  const [coverImages, setCoverImages] = useState<Record<string, string[]>>({});

  useEffect(() => {
    async function fetchCoverImages() {
      const images: Record<string, string[]> = {};

      await Promise.all(
        galleries.map(async (gallery) => {
          const artworkIds = gallery.artworkIds.slice(0, 3);

          if (artworkIds.length === 0) {
            return;
          }

          const galleryImages = await Promise.all(
            artworkIds.map(async (artworkId) => {
              const query = `
                query GetArtwork($id: Int!) {
                  artwork(id: $id) {
                    image_url
                  }
                }
              `;

              try {
                const response = await fetch(
                  `${import.meta.env.BASE_URL}graphql`,
                  {
                    method: "POST",
                    headers: {
                      "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                      query,
                      variables: { id: artworkId },
                    }),
                  },
                );

                if (!response.ok) {
                  throw new Error("Could not fetch gallery cover image");
                }

                const result = (await response.json()) as ArtworkResponse;

                if (result.errors?.length) {
                  throw new Error(result.errors[0].message);
                }

                return result.data?.artwork?.image_url ?? null;
              } catch (error) {
                console.error(`Could not fetch artwork ${artworkId}:`, error);

                return null;
              }
            }),
          );

          images[gallery.id] = galleryImages.filter(
            (imageUrl): imageUrl is string => Boolean(imageUrl),
          );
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
