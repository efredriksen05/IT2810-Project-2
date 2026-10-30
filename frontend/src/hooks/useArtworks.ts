import { useEffect, useState } from "react";
import type { Artwork } from "../types/Artwork";
import type { ArtworkSort } from "../types/ArtworkSort";

export function useArtworks(
  page: number,
  pageSize = 12,
  search = "",
  artist = "",
  sort?: ArtworkSort,
) {
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchArtworks() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(`${import.meta.env.BASE_URL}graphql`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          signal: controller.signal,
          body: JSON.stringify({
            query: `
              query GetArtworks(
                $limit: Int!
                $offset: Int!
                $search: String
                $artist: String
                $sort: ArtworkSort
              ) {
                artworks(
                  limit: $limit
                  offset: $offset
                  search: $search
                  artist: $artist
                  sort: $sort
                ) {
                  totalCount
                  artworks {
                    id
                    title
                    artist_display
                    image_url
                  }
                }
              }
            `,
            variables: {
              limit: pageSize,
              offset: (page - 1) * pageSize,
              search,
              artist,
              sort,
            },
          }),
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const result = await response.json();

        if (result.errors?.length) {
          throw new Error(result.errors[0].message);
        }

        setArtworks(result.data.artworks.artworks);
        setTotalCount(result.data.artworks.totalCount);
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchArtworks();

    return () => controller.abort();
  }, [page, pageSize, search, artist, sort]);

  return { artworks, totalCount, loading, error };
}
