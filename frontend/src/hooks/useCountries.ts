import { useEffect, useRef, useState } from "react";

export function useCountries(enabled = true) {
  const [countries, setCountries] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const hasLoaded = useRef(false);

  useEffect(() => {
    if (!enabled || hasLoaded.current) return;

    const controller = new AbortController();

    async function fetchCountries() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(`${import.meta.env.BASE_URL}graphql`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            query: `query CountryOptions { countries }`,
          }),
        });

        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const result = await response.json();
        if (result.errors?.length) throw new Error(result.errors[0].message);

        setCountries(result.data.countries);
        hasLoaded.current = true;
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    fetchCountries();
    return () => controller.abort();
  }, [enabled]);

  return { countries, loading, error };
}
