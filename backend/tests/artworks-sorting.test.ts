import { describe, expect, it } from "vitest";

type ArtworkSort = "TITLE_ASC" | "TITLE_DESC" | "ARTIST_ASC" | "ARTIST_DESC";

type Artwork = {
  id: number;
  title: string;
  artist_display: string | null;
};

type ArtworkPage = {
  totalCount: number;
  artworks: Artwork[];
};

async function fetchArtworks(
  sort?: ArtworkSort,
  limit = 6,
  offset = 0,
  search?: string,
  artist?: string,
): Promise<ArtworkPage> {
  const response = await fetch("http://127.0.0.1:3001/", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query: `
        query SortedArtworks(
          $sort: ArtworkSort
          $limit: Int!
          $offset: Int!
          $search: String
          $artist: String
        ) {
          artworks(
            sort: $sort
            limit: $limit
            offset: $offset
            search: $search
            artist: $artist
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
      variables: { sort, limit, offset, search, artist },
    }),
  });

  expect(response.ok).toBe(true);

  const result = await response.json();

  expect(result.errors).toBeUndefined();
  expect(result.data?.artworks).toBeDefined();

  return result.data.artworks;
}

function isUnknownArtist(artist: string | null | undefined): boolean {
  const name = artist?.trim().toLowerCase() ?? "";

  return name === "" || name === "unknown";
}

describe("Artwork sorting API", () => {
  it("sorts by ascending ID when no sorting option is provided", async () => {
    const result = await fetchArtworks();

    expect(result.artworks.length).toBeGreaterThan(1);

    const ids = result.artworks.map((artwork) => artwork.id);
    const sortedIds = [...ids].sort((a, b) => a - b);

    expect(ids).toEqual(sortedIds);
  });

  it.each<ArtworkSort>(["TITLE_ASC", "TITLE_DESC"])(
    "sorts artwork titles correctly with %s",
    async (sort) => {
      const result = await fetchArtworks(
        sort,
        10,
        0,
        undefined,
        "John Singer Sargent",
      );
      const direction = sort === "TITLE_ASC" ? 1 : -1;

      expect(result.artworks.length).toBeGreaterThan(1);

      const collator = new Intl.Collator("en", {
        sensitivity: "base",
      });

      const expected = [...result.artworks].sort((a, b) => {
        const comparison = collator.compare(a.title, b.title);

        return comparison === 0 ? a.id - b.id : comparison * direction;
      });

      expect(result.artworks).toEqual(expected);
    },
  );

  it.each<ArtworkSort>(["ARTIST_ASC", "ARTIST_DESC"])(
    "sorts artists correctly with %s",
    async (sort) => {
      const result = await fetchArtworks(sort);
      const direction = sort === "ARTIST_ASC" ? 1 : -1;

      expect(result.artworks.length).toBeGreaterThan(1);

      const collator = new Intl.Collator("en", {
        sensitivity: "base",
      });

      const expected = [...result.artworks].sort((a, b) => {
        const comparison = collator.compare(
          a.artist_display ?? "",
          b.artist_display ?? "",
        );

        return comparison === 0 ? a.id - b.id : comparison * direction;
      });

      expect(result.artworks).toEqual(expected);
    },
  );

  it.each<ArtworkSort>([
    "TITLE_ASC",
    "TITLE_DESC",
    "ARTIST_ASC",
    "ARTIST_DESC",
  ])("keeps sorting consistent across pages with %s", async (sort) => {
    const combined = await fetchArtworks(sort, 6, 0);
    const firstPage = await fetchArtworks(sort, 3, 0);
    const secondPage = await fetchArtworks(sort, 3, 3);

    expect(combined.artworks).toHaveLength(6);
    expect(firstPage.artworks).toHaveLength(3);
    expect(secondPage.artworks).toHaveLength(3);

    expect(firstPage.totalCount).toBe(combined.totalCount);
    expect(secondPage.totalCount).toBe(combined.totalCount);

    expect([...firstPage.artworks, ...secondPage.artworks]).toEqual(
      combined.artworks,
    );

    const ids = combined.artworks.map((artwork) => artwork.id);

    expect(new Set(ids).size).toBe(6);
  });

  it.each<ArtworkSort>([
    "TITLE_ASC",
    "TITLE_DESC",
    "ARTIST_ASC",
    "ARTIST_DESC",
  ])("combines search and artist filtering with %s", async (sort) => {
    const result = await fetchArtworks(
      sort,
      10,
      0,
      "woman",
      "John Singer Sargent",
    );

    expect(result.totalCount).toBe(1);
    expect(result.artworks).toEqual([
      {
        id: 12072,
        title: "Egyptian Woman",
        artist_display: "John Singer Sargent",
      },
    ]);
  });

  it("ignores curly double quotes when sorting titles", async () => {
    const result = await fetchArtworks("TITLE_ASC", 100, 0, "painting");

    const ids = result.artworks.map((artwork) => artwork.id);

    const artistsIndex = ids.indexOf(340799);
    const bambooIndex = ids.indexOf(744431);
    const benjaminIndex = ids.indexOf(436109);

    expect(artistsIndex).toBeGreaterThanOrEqual(0);
    expect(bambooIndex).toBeGreaterThanOrEqual(0);
    expect(benjaminIndex).toBeGreaterThanOrEqual(0);

    expect(artistsIndex).toBeLessThan(bambooIndex);
    expect(bambooIndex).toBeLessThan(benjaminIndex);

    expect(result.artworks[bambooIndex].title).toBe(
      "“Bamboo” section, from the Mustard Seed Garden Manual of Painting",
    );
  });

  it.each<ArtworkSort>(["ARTIST_ASC", "ARTIST_DESC"])(
    "places unknown artists last across pages with %s",
    async (sort) => {
      const pageSize = 100;
      const firstPage = await fetchArtworks(sort, pageSize, 0);
      const artworks = [...firstPage.artworks];

      for (
        let offset = pageSize;
        offset < firstPage.totalCount;
        offset += pageSize
      ) {
        const page = await fetchArtworks(sort, pageSize, offset);

        expect(page.totalCount).toBe(firstPage.totalCount);
        artworks.push(...page.artworks);
      }

      expect(artworks).toHaveLength(firstPage.totalCount);

      const firstUnknownIndex = artworks.findIndex((artwork) =>
        isUnknownArtist(artwork.artist_display),
      );

      expect(firstUnknownIndex).toBeGreaterThan(0);

      for (const artwork of artworks.slice(firstUnknownIndex)) {
        expect(isUnknownArtist(artwork.artist_display)).toBe(true);
      }

      const ids = artworks.map((artwork) => artwork.id);
      expect(new Set(ids).size).toBe(artworks.length);
    },
  );
});
