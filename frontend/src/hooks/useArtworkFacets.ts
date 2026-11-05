import { useEffect, useState } from "react";

export type ArtworkFacetOption = {
  value: string;
  count: number;
};

export type ArtworkFacetOptions = {
  artists: ArtworkFacetOption[];
  countries: ArtworkFacetOption[];
  cultures: ArtworkFacetOption[];
  artPeriods: ArtworkFacetOption[];
  periods: ArtworkFacetOption[];
};

type ArtworkFacetFilters = {
  search: string;
  artistSearch: string;
  artists: string[];
  countries: string[];
  cultures: string[];
  artPeriods: string[];
  period: string | undefined;
  dateFrom: number | undefined;
  dateTo: number | undefined;
};

const emptyOptions: ArtworkFacetOptions = {
  artists: [],
  countries: [],
  cultures: [],
  artPeriods: [],
  periods: [],
};

export function useArtworkFacets(filters: ArtworkFacetFilters, enabled = true) {
  const [options, setOptions] = useState<ArtworkFacetOptions>(emptyOptions);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const {
    search,
    artistSearch,
    artists,
    countries,
    cultures,
    artPeriods,
    period,
    dateFrom,
    dateTo,
  } = filters;

  useEffect(() => {
    if (!enabled) return;

    const controller = new AbortController();

    async function fetchFacets() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(`${import.meta.env.BASE_URL}graphql`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            query: `
              query ArtworkFilterOptions(
                $search: String
                $artistSearch: String
                $artists: [String!]
                $countries: [String!]
                $cultures: [String!]
                $artPeriods: [String!]
                $period: ArtworkPeriod
                $dateFrom: Int
                $dateTo: Int
              ) {
                artworkFilterOptions(
                  search: $search
                  artistSearch: $artistSearch
                  artists: $artists
                  countries: $countries
                  cultures: $cultures
                  artPeriods: $artPeriods
                  period: $period
                  dateFrom: $dateFrom
                  dateTo: $dateTo
                ) {
                  artists { value count }
                  countries { value count }
                  cultures { value count }
                  artPeriods { value count }
                  periods { value count }
                }
              }
            `,
            variables: {
              search,
              artistSearch,
              artists,
              countries,
              cultures,
              artPeriods,
              period,
              dateFrom,
              dateTo,
            },
          }),
        });

        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const result = await response.json();
        if (result.errors?.length) throw new Error(result.errors[0].message);

        setOptions(result.data.artworkFilterOptions);
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    fetchFacets();
    return () => controller.abort();
  }, [
    enabled,
    search,
    artistSearch,
    artists,
    countries,
    cultures,
    artPeriods,
    period,
    dateFrom,
    dateTo,
  ]);

  return { options, loading, error };
}
