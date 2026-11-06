import { useEffect, useRef, useState } from "react";

type ArtworkOptionField = "cultures" | "artPeriods";

export function useArtworkOptions(field: ArtworkOptionField, enabled = true) {
  const [options, setOptions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const hasLoaded = useRef(false);

  useEffect(() => {
    if (!enabled || hasLoaded.current) return;

    const controller = new AbortController();

    async function fetchOptions() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(`${import.meta.env.BASE_URL}graphql`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            query: `query ArtworkFilterOptions { ${field} }`,
          }),
        });

        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const result = await response.json();
        if (result.errors?.length) throw new Error(result.errors[0].message);

        setOptions(result.data[field]);
        hasLoaded.current = true;
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    fetchOptions();
    return () => controller.abort();
  }, [enabled, field]);

  return { options, loading, error };
}
