import { useEffect, useState } from "react";

export function useArtists(search = "", enabled = true) {
  const [artists, setArtists] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!enabled) return;

    const controller = new AbortController();

    async function fetchArtists() {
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
              query ArtistOptions($search: String, $limit: Int!, $offset: Int!) {
                artists(search: $search, limit: $limit, offset: $offset)
              }
            `,
            variables: {
              search: search.trim(),
              limit: 50,
              offset: 0,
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

        setArtists(result.data.artists);
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchArtists();

    return () => controller.abort();
  }, [search, enabled]);
  return { artists, loading, error };
}
