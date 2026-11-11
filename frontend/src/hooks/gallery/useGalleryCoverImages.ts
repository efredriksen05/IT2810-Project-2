import { gql, type TypedDocumentNode } from "@apollo/client";
import { useApolloClient } from "@apollo/client/react";
import { useEffect, useState } from "react";
import type { Gallery } from "../../types/Gallery";

type ArtworkImageData = {
  artwork: {
    image_url: string | null;
  } | null;
};

type ArtworkImageVariables = {
  id: number;
};

const GET_ARTWORK_IMAGE: TypedDocumentNode<
  ArtworkImageData,
  ArtworkImageVariables
> = gql`
  query GetArtworkImage($id: Int!) {
    artwork(id: $id) {
      id
      image_url
    }
  }
`;

export function useGalleryCoverImages(galleries: Gallery[]) {
  const client = useApolloClient();

  const [coverImages, setCoverImages] = useState<Record<string, string[]>>({});

  useEffect(() => {
    let cancelled = false;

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
              try {
                const { data } = await client.query({
                  query: GET_ARTWORK_IMAGE,
                  variables: { id: artworkId },
                  fetchPolicy: "cache-first",
                });

                return data?.artwork?.image_url ?? null;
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

      if (!cancelled) {
        setCoverImages(images);
      }
    }

    if (galleries.length === 0) {
      return;
    }

    void fetchCoverImages();

    return () => {
      cancelled = true;
    };
  }, [client, galleries]);

  return coverImages;
}
