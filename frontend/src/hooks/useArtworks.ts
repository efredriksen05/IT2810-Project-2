import { useEffect, useState } from "react";
import type { Artwork } from "../types/Artwork";

export function useArtworks() {
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchArtworks() {
      try {
        const response = await fetch("/graphql", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            query: `
                            query {
                                artworks {
                                    id
                                    title
                                    artist_display
                                    image_id
                                }
                            }
                        `,
          }),
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const result = await response.json();

        if (result.errors?.length) {
          throw new Error(result.errors[0].message);
        }

        setArtworks(result.data.artworks.slice(0, 12));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        setLoading(false);
      }
    }

    fetchArtworks();
  }, []);

  return { artworks, loading, error };
}
