import { randomUUID } from "node:crypto";
import { MongoClient } from "mongodb";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createArtworkResolvers } from "../src/graphql/resolvers/artworkResolvers.js";

const client = new MongoClient(
  process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27018",
  { serverSelectionTimeoutMS: 5000 },
);
const db = client.db(`artex_artwork_refactor_${randomUUID()}`);
const resolvers = createArtworkResolvers(db);
let connected = false;

beforeAll(async () => {
  await client.connect();
  connected = true;
  await db.collection("met_artworks").insertMany([
    {
      id: 1,
      title: "“Alpha”",
      artist_display: "Alice",
      country: "France",
      culture: "French",
      period: "Modern",
      date_start: 1800,
      date_end: 1850,
    },
    {
      id: 2,
      title: "Alpha",
      artist_display: "Bob",
      country: "UK",
      culture: "British",
      period: "Modern",
      date_start: 1890,
      date_end: 1910,
    },
    {
      id: 3,
      title: "Beta",
      artist_display: "Alice",
      country: " France ",
      culture: "French",
      period: "Earlier",
      date_start: 1500,
      date_end: 1600,
    },
    {
      id: 4,
      title: "Literal .*",
      artist_display: "unknown",
      country: "UK",
      culture: "British",
      period: "Modern",
      date_start: null,
      date_end: null,
    },
    {
      id: 5,
      title: "Gamma",
      artist_display: null,
      country: "France",
      culture: "French",
      period: "Earlier",
      date_start: 1400,
      date_end: 1400,
    },
  ]);
}, 15000);
afterAll(async () => {
  try {
    if (connected) await db.dropDatabase();
  } finally {
    await client.close();
  }
});

async function list(
  filters: Parameters<typeof resolvers.artworks>[1] = { limit: 100, offset: 0 },
) {
  return resolvers.artworks(null, filters);
}

describe("refactored artwork queries against MongoDB", () => {
  it.each([
    { search: "Alpha Alice", expectedIds: [1] },
    { search: "Alice Alpha", expectedIds: [1] },
    { search: "  ALPHA   alice  ", expectedIds: [1] },
    { search: "Alpha MissingArtist", expectedIds: [] },
    { search: "Literal .*", expectedIds: [4] },
  ])(
    "matches every search term across title and artist: $search",
    async ({ search, expectedIds }) => {
      const result = await list({
        limit: 100,
        offset: 0,
        search,
      });

      expect(result.artworks.map((artwork) => artwork.id)).toEqual(expectedIds);
      expect(result.totalCount).toBe(expectedIds.length);
    },
  );

  it.each(["Alpha", "ALPHA"])(
    "ranks exact title matches first with default sorting: %s",
    async (search) => {
      const result = await list({
        limit: 100,
        offset: 0,
        search,
      });

      expect(result.artworks.map((artwork) => artwork.id)).toEqual([2, 1]);
      expect(result.totalCount).toBe(2);
    },
  );

  it("paginates the ranked results without changing the total count", async () => {
    const firstPage = await list({
      limit: 1,
      offset: 0,
      search: "Alpha",
    });
    const secondPage = await list({
      limit: 1,
      offset: 1,
      search: "Alpha",
    });

    expect(firstPage.artworks.map((artwork) => artwork.id)).toEqual([2]);
    expect(secondPage.artworks.map((artwork) => artwork.id)).toEqual([1]);
    expect(firstPage.totalCount).toBe(2);
    expect(secondPage.totalCount).toBe(2);
  });

  it("preserves explicit sorting instead of prioritizing exact titles", async () => {
    const result = await list({
      limit: 100,
      offset: 0,
      search: "Alpha",
      sort: "TITLE_ASC",
    });

    expect(result.artworks.map((artwork) => artwork.id)).toEqual([1, 2]);
  });

  it("uses the combined search when calculating facet counts", async () => {
    const facets = await resolvers.artworkFilterOptions(null, {
      search: "Alpha Alice",
    });

    expect(facets.artists).toEqual([{ value: "Alice", count: 1 }]);
    expect(facets.countries).toEqual([{ value: "France", count: 1 }]);
  });

  it("returns year bounds for all artworks, including end years and start-year fallbacks", async () => {
    const facets = await resolvers.artworkFilterOptions(null, {});
    expect(facets.yearBounds).toEqual({ minYear: 1400, maxYear: 1910 });
  });

  it.each([
    { filters: { origins: ["United Kingdom"] }, minYear: 1890, maxYear: 1910 },
    { filters: { artists: ["Alice"] }, minYear: 1500, maxYear: 1850 },
    { filters: { search: "Gamma" }, minYear: 1400, maxYear: 1400 },
  ])(
    "bases year bounds on the matching artworks: $filters",
    async ({ filters, minYear, maxYear }) => {
      const facets = await resolvers.artworkFilterOptions(null, filters);
      expect(facets.yearBounds).toEqual({ minYear, maxYear });
    },
  );

  it("leaves the selected time filter out of the year bounds", async () => {
    for (const time of [
      { dateFrom: 1840, dateTo: 1900 },
      { period: "YEARS_1800_1899" as const },
    ]) {
      const facets = await resolvers.artworkFilterOptions(null, {
        artists: ["Alice"],
        ...time,
      });
      expect(facets.yearBounds).toEqual({ minYear: 1500, maxYear: 1850 });
    }
  });

  it("groups art periods that only differ in letter case or dash style", async () => {
    const caseDb = client.db(`artex_case_${randomUUID()}`);
    const caseResolvers = createArtworkResolvers(caseDb);
    try {
      await caseDb.collection("met_artworks").insertMany([
        { id: 1, title: "A", period: "Edo period (1615–1868)" },
        { id: 2, title: "B", period: "Edo period (1615–1868) " },
        { id: 3, title: "C", period: "Edo Period (1615-1868)" },
        { id: 4, title: "D", period: "Late Republic" },
      ]);

      const facets = await caseResolvers.artworkFilterOptions(null, {});
      expect(facets.artPeriods).toEqual([
        { value: "Edo period (1615–1868)", count: 3 },
        { value: "Late Republic", count: 1 },
      ]);

      const result = await caseResolvers.artworks(null, {
        limit: 100,
        offset: 0,
        artPeriods: ["Edo Period (1615-1868)"],
      });
      expect(result.artworks.map((row) => row.id)).toEqual([1, 2, 3]);
    } finally {
      await caseDb.dropDatabase();
    }
  });

  it("returns null year bounds when no matching artwork has a year", async () => {
    const undated = await resolvers.artworkFilterOptions(null, {
      search: "Literal",
    });
    expect(undated.yearBounds).toBeNull();

    const emptyResolvers = createArtworkResolvers(
      client.db(`artex_empty_${randomUUID()}`),
    );
    const empty = await emptyResolvers.artworkFilterOptions(null, {});
    expect(empty.yearBounds).toBeNull();
  });

  it("preserves default order, quoted-title sorting and stable pagination", async () => {
    const all = await list();
    expect(all.artworks.map((row) => row.id)).toEqual([1, 2, 3, 4, 5]);
    const sorted = await list({ limit: 100, offset: 0, sort: "TITLE_ASC" });
    expect(sorted.artworks.map((row) => row.id)).toEqual([1, 2, 3, 5, 4]);
    const secondPage = await list({ limit: 2, offset: 2, sort: "TITLE_ASC" });
    expect(secondPage.totalCount).toBe(5);
    expect(secondPage.artworks.map((row) => row.id)).toEqual([3, 5]);
  });

  it("escapes literal search patterns and preserves singular filter compatibility", async () => {
    expect(
      (await list({ limit: 100, offset: 0, search: ".*" })).artworks.map(
        (row) => row.id,
      ),
    ).toEqual([4]);
    expect(
      (
        await list({
          limit: 100,
          offset: 0,
          artist: "Alice",
          country: "France",
        })
      ).artworks.map((row) => row.id),
    ).toEqual([1, 3]);
    expect(
      (
        await list({
          limit: 100,
          offset: 0,
          country: "UK",
          countries: ["France"],
        })
      ).artworks.map((row) => row.id),
    ).toEqual([1, 3, 5]);
  });

  it("keeps period/date overlap behavior and excludes unknown dates from ranges", async () => {
    const period = await list({
      limit: 100,
      offset: 0,
      period: "YEARS_1800_1899",
    });
    expect(period.artworks.map((row) => row.id)).toEqual([1, 2]);
    const range = await list({
      limit: 100,
      offset: 0,
      dateFrom: 1840,
      dateTo: 1900,
    });
    expect(range.artworks.map((row) => row.id)).toEqual([1, 2]);
    const sorted = await list({ limit: 100, offset: 0, sort: "YEAR_ASC" });
    expect(sorted.artworks.map((row) => row.id)).toEqual([5, 3, 1, 2, 4]);
  });

  it.each([
    { origins: ["France"], expectedIds: [1, 3, 5] },
    { origins: ["United Kingdom"], expectedIds: [2, 4] },
    { origins: ["France", "United Kingdom"], expectedIds: [1, 2, 3, 4, 5] },
    // Old links may still use a raw country or culture value.
    { origins: ["French"], expectedIds: [1, 3, 5] },
    { origins: ["Atlantis"], expectedIds: [] },
  ])(
    "filters grouped origins by country or culture: $origins",
    async ({ origins, expectedIds }) => {
      const result = await list({ limit: 100, offset: 0, origins });
      expect(result.artworks.map((row) => row.id)).toEqual(expectedIds);
      expect(result.totalCount).toBe(expectedIds.length);
    },
  );

  it("groups countries and cultures into one origin facet", async () => {
    const forAlice = await resolvers.artworkFilterOptions(null, {
      artists: ["Alice"],
    });
    expect(forAlice.origins).toEqual([{ value: "France", count: 2 }]);

    const withOwnSelection = await resolvers.artworkFilterOptions(null, {
      origins: ["United Kingdom"],
    });
    expect(withOwnSelection.origins).toEqual([
      { value: "France", count: 3 },
      { value: "United Kingdom", count: 2 },
    ]);
  });

  it("computes facet counts using the other filters while omitting its own", async () => {
    const facets = await resolvers.artworkFilterOptions(null, {
      countries: ["France"],
      artists: ["Alice"],
      period: "YEARS_1800_1899",
    });
    expect(facets.countries).toEqual([{ value: "France", count: 1 }]);
    expect(facets.artists).toEqual([{ value: "Alice", count: 1 }]);
    expect(facets.periods).toEqual([
      { value: "YEARS_1500_1799", count: 1 },
      { value: "YEARS_1800_1899", count: 1 },
    ]);
    const filtered = await list({
      limit: 100,
      offset: 0,
      countries: ["France"],
      artists: ["Alice"],
      period: "YEARS_1800_1899",
    });
    expect(filtered.totalCount).toBe(1);
  });
});
