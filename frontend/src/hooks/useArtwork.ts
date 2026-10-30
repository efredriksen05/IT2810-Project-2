import { useEffect, useState } from "react";
import type { Artwork } from "../types/Artwork";

export function useArtwork(id: number) {
  const [artwork, setArtwork] = useState<Artwork | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function fetchArtwork() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${import.meta.env.BASE_URL}graphql`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          signal: controller.signal,
          body: JSON.stringify({
            query: `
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
            `,
            variables: { id },
          }),
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const result = await response.json();

        if (result.errors?.length) {
          throw new Error(result.errors[0].message);
        }

        setArtwork(result.data.artwork);
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchArtwork();

    return () => controller.abort();
  }, [id]);

  return { artwork, loading, error };
}
