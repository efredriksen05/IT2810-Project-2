import { describe, expect, it } from "vitest";
import {
  fetchArtworkFacets,
  fetchFilteredArtworks,
} from "./helpers/artworkApi.js";

async function fetchArtworks(
  artist?: string,
  search?: string,
  limit = 10,
  offset = 0,
) {
  const response = await fetch("http://127.0.0.1:3001/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query: `
        query FilterArtworks($artist: String, $search: String, $limit: Int!, $offset: Int!) {
          artworks(artist: $artist, search: $search, limit: $limit, offset: $offset) {
            totalCount
            artworks { id title artist_display }
          }
        }
      `,
      variables: { artist, search, limit, offset },
    }),
  });

  expect(response.ok).toBe(true);
  const result = await response.json();
  expect(result.errors).toBeUndefined();
  return result.data.artworks;
}

describe("Artwork filtering API", () => {
  it("returns only artworks by the selected artist", async () => {
    const artist = "John Singer Sargent";
    const result = await fetchArtworks(artist);

    expect(result.totalCount).toBeGreaterThan(0);
    expect(result.artworks.length).toBeGreaterThan(0);
    expect(
      result.artworks.every(
        (artwork: { artist_display: string }) =>
          artwork.artist_display === artist,
      ),
    ).toBe(true);
  });

  it("combines artist filtering with artwork search", async () => {
    const result = await fetchArtworks("John Singer Sargent", "woman");

    expect(result.totalCount).toBeGreaterThan(0);
    expect(result.artworks).toHaveLength(Math.min(result.totalCount, 10));
    for (const artwork of result.artworks) {
      expect(artwork.artist_display).toBe("John Singer Sargent");
      expect(artwork.title).toMatch(/woman/i);
    }
  });

  it("paginates filtered artworks while keeping the total count", async () => {
    const artist = "John Singer Sargent";
    const combined = await fetchArtworks(artist, undefined, 2, 0);
    const firstPage = await fetchArtworks(artist, undefined, 1, 0);
    const secondPage = await fetchArtworks(artist, undefined, 1, 1);

    expect(combined.totalCount).toBeGreaterThanOrEqual(2);
    expect(firstPage.totalCount).toBe(combined.totalCount);
    expect(secondPage.totalCount).toBe(combined.totalCount);
    expect([...firstPage.artworks, ...secondPage.artworks]).toEqual(
      combined.artworks,
    );
    expect(firstPage.artworks[0].id).not.toBe(secondPage.artworks[0].id);
  });

  it("returns no artworks when the selected artist does not exist", async () => {
    const result = await fetchArtworks("nonexistent-artist-987654");

    expect(result.totalCount).toBe(0);
    expect(result.artworks).toEqual([]);
  });

  it("matches any selected artists", async () => {
    const facets = await fetchArtworkFacets();
    const selected = facets.artists.slice(0, 2);
    expect(selected).toHaveLength(2);

    const individualResults = await Promise.all(
      selected.map(({ value }) =>
        fetchFilteredArtworks({ artists: [value] }, 1),
      ),
    );
    const combined = await fetchFilteredArtworks({
      artists: selected.map(({ value }) => value),
    });

    expect(combined.totalCount).toBe(
      individualResults.reduce((sum, result) => sum + result.totalCount, 0),
    );
    for (const artwork of combined.artworks) {
      expect(selected.map(({ value }) => value)).toContain(
        artwork.artist_display?.trim(),
      );
    }
  });

  it("matches any selected countries", async () => {
    const facets = await fetchArtworkFacets();
    const selected = facets.countries.slice(0, 2);
    expect(selected).toHaveLength(2);

    const individualResults = await Promise.all(
      selected.map(({ value }) =>
        fetchFilteredArtworks({ countries: [value] }, 1),
      ),
    );
    const combined = await fetchFilteredArtworks({
      countries: selected.map(({ value }) => value),
    });

    expect(combined.totalCount).toBe(
      individualResults.reduce((sum, result) => sum + result.totalCount, 0),
    );
    for (const artwork of combined.artworks) {
      expect(selected.map(({ value }) => value)).toContain(
        artwork.country?.trim(),
      );
    }
  });

  it("matches any selected cultures and art periods", async () => {
    const facets = await fetchArtworkFacets();
    const cultures = facets.cultures.slice(0, 2);
    const artPeriods = facets.artPeriods.slice(0, 2);
    expect(cultures).toHaveLength(2);
    expect(artPeriods).toHaveLength(2);

    const [
      cultureSingles,
      cultureCombined,
      artPeriodSingles,
      artPeriodCombined,
    ] = await Promise.all([
      Promise.all(
        cultures.map(({ value }) =>
          fetchFilteredArtworks({ cultures: [value] }, 1),
        ),
      ),
      fetchFilteredArtworks({ cultures: cultures.map(({ value }) => value) }),
      Promise.all(
        artPeriods.map(({ value }) =>
          fetchFilteredArtworks({ artPeriods: [value] }, 1),
        ),
      ),
      fetchFilteredArtworks({
        artPeriods: artPeriods.map(({ value }) => value),
      }),
    ]);

    expect(cultureCombined.totalCount).toBe(
      cultureSingles.reduce((sum, result) => sum + result.totalCount, 0),
    );
    expect(artPeriodCombined.totalCount).toBe(
      artPeriodSingles.reduce((sum, result) => sum + result.totalCount, 0),
    );
    for (const artwork of cultureCombined.artworks) {
      expect(cultures.map(({ value }) => value)).toContain(
        artwork.culture?.trim(),
      );
    }
    for (const artwork of artPeriodCombined.artworks) {
      expect(artPeriods.map(({ value }) => value)).toContain(
        artwork.period?.trim(),
      );
    }
  });

  it("combines filters from different categories with AND", async () => {
    const facets = await fetchArtworkFacets();
    let countryAndCulture: { country: string; culture: string } | undefined;

    for (const country of [...facets.countries].sort(
      (a, b) => b.count - a.count,
    )) {
      const countryFacets = await fetchArtworkFacets({
        countries: [country.value],
      });
      if (countryFacets.cultures[0]) {
        countryAndCulture = {
          country: country.value,
          culture: countryFacets.cultures[0].value,
        };
        break;
      }
    }
    expect(countryAndCulture).toBeDefined();

    const result = await fetchFilteredArtworks({
      countries: [countryAndCulture!.country],
      cultures: [countryAndCulture!.culture],
    });

    expect(result.totalCount).toBeGreaterThan(0);
    for (const artwork of result.artworks) {
      expect(artwork.country?.trim()).toBe(countryAndCulture!.country);
      expect(artwork.culture?.trim()).toBe(countryAndCulture!.culture);
    }
  });

  it("filters by each available historical period", async () => {
    const facets = await fetchArtworkFacets();
    const buckets = {
      BEFORE_1500: (start: number) => start <= 1499,
      YEARS_1500_1799: (start: number, end: number) =>
        start <= 1799 && end >= 1500,
      YEARS_1800_1899: (start: number, end: number) =>
        start <= 1899 && end >= 1800,
      YEARS_1900_PLUS: (_start: number, end: number) => end >= 1900,
    } as const;

    for (const option of facets.periods) {
      const period = option.value as keyof typeof buckets;
      const result = await fetchFilteredArtworks({ period }, 100);
      expect(result.totalCount).toBeGreaterThan(0);
      for (const artwork of result.artworks) {
        expect(artwork.date_start).not.toBeNull();
        const start = artwork.date_start!;
        const end = artwork.date_end ?? start;
        expect(buckets[period](start, end)).toBe(true);
      }
    }
  });

  it("filters by exact year range and combines the range with search", async () => {
    const result = await fetchFilteredArtworks({
      artists: ["John Singer Sargent"],
      search: "woman",
      dateFrom: 1800,
      dateTo: 1900,
    });

    expect(result.totalCount).toBeGreaterThan(0);
    for (const artwork of result.artworks) {
      expect(artwork.artist_display).toBe("John Singer Sargent");
      expect(artwork.title.toLowerCase()).toContain("woman");
      expect(artwork.date_start).not.toBeNull();
      expect(artwork.date_start!).toBeLessThanOrEqual(1900);
      expect(artwork.date_end ?? artwork.date_start!).toBeGreaterThanOrEqual(
        1800,
      );
    }
  });
});
