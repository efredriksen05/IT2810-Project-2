import { describe, expect, it } from "vitest";

type ArtworkFilters = {
  search?: string;
  artists?: string[];
  countries?: string[];
  cultures?: string[];
  artPeriods?: string[];
  period?: "BEFORE_1500" | "YEARS_1500_1799" | "CENTURY_19" | "CENTURY_20_PLUS";
  dateFrom?: number;
  dateTo?: number;
};

type FilteredArtwork = {
  id: number;
  title: string;
  artist_display: string | null;
  date_start: number | null;
  date_end: number | null;
  country: string | null;
  culture: string | null;
  period: string | null;
};

type FacetOption = { value: string; count: number };
type ArtworkFacets = {
  artists: FacetOption[];
  countries: FacetOption[];
  cultures: FacetOption[];
  artPeriods: FacetOption[];
  periods: FacetOption[];
};

async function fetchArtworks(
  artist?: string,
  search?: string,
  limit = 10,
  offset = 0,
) {
  const response = await fetch("http://127.0.0.1:3001/", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query: `
        query FilterArtworks(
          $artist: String
          $search: String
          $limit: Int!
          $offset: Int!
        ) {
          artworks(
            artist: $artist
            search: $search
            limit: $limit
            offset: $offset
          ) {
            totalCount
            artworks {
              id
              title
              artist_display
            }
          }
        }
      `,
      variables: { artist, search, limit, offset },
    }),
  });

  expect(response.ok).toBe(true);

  const result = await response.json();

  expect(result.errors).toBeUndefined();
  expect(result.data?.artworks).toBeDefined();

  return result.data.artworks;
}

async function fetchArtists(search?: string, limit = 5, offset = 0) {
  const response = await fetch("http://127.0.0.1:3001/", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query: `
        query ArtistOptions(
          $search: String
          $limit: Int!
          $offset: Int!
        ) {
          artists(search: $search, limit: $limit, offset: $offset)
        }
      `,
      variables: { search, limit, offset },
    }),
  });

  expect(response.ok).toBe(true);

  const result = await response.json();

  expect(result.errors).toBeUndefined();
  expect(result.data?.artists).toBeDefined();

  return result.data.artists as string[];
}

async function fetchFilteredArtworks(
  filters: ArtworkFilters = {},
  limit = 100,
  offset = 0,
) {
  const response = await fetch("http://127.0.0.1:3001/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query: `
        query FilterArtworks(
          $search: String
          $artists: [String!]
          $countries: [String!]
          $cultures: [String!]
          $artPeriods: [String!]
          $period: ArtworkPeriod
          $dateFrom: Int
          $dateTo: Int
          $limit: Int!
          $offset: Int!
        ) {
          artworks(
            search: $search
            artists: $artists
            countries: $countries
            cultures: $cultures
            artPeriods: $artPeriods
            period: $period
            dateFrom: $dateFrom
            dateTo: $dateTo
            limit: $limit
            offset: $offset
          ) {
            totalCount
            artworks {
              id
              title
              artist_display
              date_start
              date_end
              country
              culture
              period
            }
          }
        }
      `,
      variables: { ...filters, limit, offset },
    }),
  });

  expect(response.ok).toBe(true);
  const result = await response.json();
  expect(result.errors).toBeUndefined();
  expect(result.data?.artworks).toBeDefined();
  return result.data.artworks as { totalCount: number; artworks: FilteredArtwork[] };
}

async function fetchArtworkFacets(filters: ArtworkFilters = {}, artistSearch = "") {
  const response = await fetch("http://127.0.0.1:3001/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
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
      variables: { ...filters, artistSearch },
    }),
  });

  expect(response.ok).toBe(true);
  const result = await response.json();
  expect(result.errors).toBeUndefined();
  expect(result.data?.artworkFilterOptions).toBeDefined();
  return result.data.artworkFilterOptions as ArtworkFacets;
}

describe("Artwork filtering API", () => {
  it("returns only artworks by the selected artist", async () => {
    const artist = "John Singer Sargent";
    const result = await fetchArtworks(artist);

    expect(result.totalCount).toBeGreaterThan(0);
    expect(result.artworks.length).toBeGreaterThan(0);

    for (const artwork of result.artworks) {
      expect(artwork.artist_display).toBe(artist);
    }
  });

  it("combines artist filtering with artwork search", async () => {
    const result = await fetchArtworks("John Singer Sargent", "woman");

    expect(result.totalCount).toBe(1);
    expect(result.artworks).toEqual([
      {
        id: 12072,
        title: "Egyptian Woman",
        artist_display: "John Singer Sargent",
      },
    ]);
  });

  it("paginates filtered artworks while keeping the total count", async () => {
    const artist = "John Singer Sargent";

    const combined = await fetchArtworks(artist, undefined, 2, 0);
    const firstPage = await fetchArtworks(artist, undefined, 1, 0);
    const secondPage = await fetchArtworks(artist, undefined, 1, 1);

    expect(combined.totalCount).toBeGreaterThanOrEqual(2);
    expect(firstPage.totalCount).toBe(combined.totalCount);
    expect(secondPage.totalCount).toBe(combined.totalCount);

    expect(firstPage.artworks).toHaveLength(1);
    expect(secondPage.artworks).toHaveLength(1);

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

  it("returns a limited list of unique, non-empty artist names", async () => {
    const artists = await fetchArtists(undefined, 5, 0);

    expect(artists).toHaveLength(5);
    expect(new Set(artists).size).toBe(artists.length);

    for (const artist of artists) {
      expect(artist.trim().length).toBeGreaterThan(0);
    }
  });

  it("searches artist options regardless of letter case", async () => {
    const lowercase = await fetchArtists("sargent");
    const uppercase = await fetchArtists("SARGENT");

    expect(lowercase).toContain("John Singer Sargent");
    expect(uppercase).toEqual(lowercase);
  });

  it("paginates artist options without overlap", async () => {
    const combined = await fetchArtists(undefined, 10, 0);
    const firstPage = await fetchArtists(undefined, 5, 0);
    const secondPage = await fetchArtists(undefined, 5, 5);

    expect(firstPage).toHaveLength(5);
    expect(secondPage).toHaveLength(5);

    expect([...firstPage, ...secondPage]).toEqual(combined);
    expect(new Set(combined).size).toBe(10);
  });

  it("matches any selected country and reports the matching option counts", async () => {
    const facets = await fetchArtworkFacets();
    const selectedCountries = facets.countries.slice(0, 2);
    expect(selectedCountries.length).toBe(2);

    const result = await fetchFilteredArtworks({
      countries: selectedCountries.map(({ value }) => value),
    });

    expect(result.totalCount).toBe(
      selectedCountries.reduce((total, option) => total + option.count, 0),
    );
    expect(result.artworks.length).toBeGreaterThan(0);
    for (const artwork of result.artworks) {
      expect(selectedCountries.map(({ value }) => value)).toContain(
        artwork.country?.trim(),
      );
    }
  });

  it("matches any selected artist and searches the available artist facets", async () => {
    const allFacets = await fetchArtworkFacets();
    const selectedArtists = allFacets.artists.slice(0, 2);
    expect(selectedArtists.length).toBe(2);

    const result = await fetchFilteredArtworks({
      artists: selectedArtists.map(({ value }) => value),
    });

    expect(result.totalCount).toBe(
      selectedArtists.reduce((total, option) => total + option.count, 0),
    );
    for (const artwork of result.artworks) {
      expect(selectedArtists.map(({ value }) => value)).toContain(
        artwork.artist_display?.trim(),
      );
    }

    const matchingArtists = await fetchArtworkFacets({}, "sargent");
    expect(matchingArtists.artists.length).toBeGreaterThan(0);
    for (const option of matchingArtists.artists) {
      expect(option.value.toLowerCase()).toContain("sargent");
      expect(option.count).toBeGreaterThan(0);
    }
  });

  it("matches any selected culture or art period", async () => {
    const facets = await fetchArtworkFacets();
    const selectedCultures = facets.cultures.slice(0, 2);
    const selectedArtPeriods = facets.artPeriods.slice(0, 2);
    expect(selectedCultures.length).toBe(2);
    expect(selectedArtPeriods.length).toBe(2);

    const cultureResult = await fetchFilteredArtworks({
      cultures: selectedCultures.map(({ value }) => value),
    });
    const artPeriodResult = await fetchFilteredArtworks({
      artPeriods: selectedArtPeriods.map(({ value }) => value),
    });

    expect(cultureResult.totalCount).toBe(
      selectedCultures.reduce((total, option) => total + option.count, 0),
    );
    expect(artPeriodResult.totalCount).toBe(
      selectedArtPeriods.reduce((total, option) => total + option.count, 0),
    );

    for (const artwork of cultureResult.artworks) {
      expect(selectedCultures.map(({ value }) => value)).toContain(
        artwork.culture?.trim(),
      );
    }
    for (const artwork of artPeriodResult.artworks) {
      expect(selectedArtPeriods.map(({ value }) => value)).toContain(
        artwork.period?.trim(),
      );
    }
  });

  it("combines country and culture filters", async () => {
    const allFacets = await fetchArtworkFacets();
    let selectedCountryAndCulture:
      | { country: string; culture: string }
      | undefined;

    for (const option of [...allFacets.countries].sort((a, b) => b.count - a.count)) {
      const countryFacets = await fetchArtworkFacets({ countries: [option.value] });
      const culture = countryFacets.cultures[0]?.value;
      if (culture) {
        selectedCountryAndCulture = { country: option.value, culture };
        break;
      }
    }
    expect(selectedCountryAndCulture).toBeDefined();

    const result = await fetchFilteredArtworks({
      countries: [selectedCountryAndCulture!.country],
      cultures: [selectedCountryAndCulture!.culture],
    });

    expect(result.totalCount).toBeGreaterThan(0);
    for (const artwork of result.artworks) {
      expect(artwork.country?.trim()).toBe(selectedCountryAndCulture!.country);
      expect(artwork.culture?.trim()).toBe(selectedCountryAndCulture!.culture);
    }
  });

  it("only offers time periods that have matches for the selected country", async () => {
    const allFacets = await fetchArtworkFacets();
    const country = allFacets.countries[0]?.value;
    expect(country).toBeDefined();

    const countryFacets = await fetchArtworkFacets({ countries: [country!] });
    const timePeriods = [
      "BEFORE_1500",
      "YEARS_1500_1799",
      "CENTURY_19",
      "CENTURY_20_PLUS",
    ] as const;

    for (const period of timePeriods) {
      const result = await fetchFilteredArtworks({ countries: [country!], period }, 1);
      const option = countryFacets.periods.find((candidate) => candidate.value === period);

      expect(option !== undefined).toBe(result.totalCount > 0);
      if (option) expect(option.count).toBe(result.totalCount);
    }
  });

  it("filters artworks by an exact year range and combines it with search", async () => {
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
      expect(artwork.date_end ?? artwork.date_start!).toBeGreaterThanOrEqual(1800);
    }
  });
});
