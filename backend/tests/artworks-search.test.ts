import { describe, expect, it } from "vitest";

async function fetchArtworks(search?: string, limit = 3, offset = 0) {
  const response = await fetch("http://localhost:3001/", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query: `
        query SearchArtworks($search: String, $limit: Int!, $offset: Int!) {
          artworks(search: $search, limit: $limit, offset: $offset) {
            totalCount
            artworks {
              id
              title
              artist_display
            }
          }
        }
      `,
      variables: { search, limit, offset },
    }),
  });

  expect(response.ok).toBe(true);

  const result = await response.json();

  expect(result.errors).toBeUndefined();
  expect(result.data?.artworks).toBeDefined();

  return result.data.artworks;
}

describe("Artwork search API", () => {
  it("returns an empty list and zero count when no artworks match", async () => {
    const result = await fetchArtworks("zzzz-no-matching-artwork-987654");

    expect(result.totalCount).toBe(0);
    expect(result.artworks).toEqual([]);
  });

  it("returns the same results regardless of letter case", async () => {
    const lowercase = await fetchArtworks("woman");
    const uppercase = await fetchArtworks("WOMAN");

    expect(lowercase.totalCount).toBeGreaterThan(0);
    expect(uppercase).toEqual(lowercase);
  });

  it("treats empty and whitespace-only searches as no search", async () => {
    const withoutSearch = await fetchArtworks();
    const emptySearch = await fetchArtworks("");
    const whitespaceSearch = await fetchArtworks("   ");

    expect(withoutSearch.totalCount).toBeGreaterThan(0);
    expect(emptySearch).toEqual(withoutSearch);
    expect(whitespaceSearch).toEqual(withoutSearch);
  });

  it("paginates matching artworks and keeps the same total count", async () => {
    const combined = await fetchArtworks("woman", 6, 0);
    const firstPage = await fetchArtworks("woman", 3, 0);
    const secondPage = await fetchArtworks("woman", 3, 3);

    expect(combined.totalCount).toBeGreaterThanOrEqual(6);
    expect(firstPage.totalCount).toBe(combined.totalCount);
    expect(secondPage.totalCount).toBe(combined.totalCount);

    expect(firstPage.artworks).toHaveLength(3);
    expect(secondPage.artworks).toHaveLength(3);

    expect([...firstPage.artworks, ...secondPage.artworks]).toEqual(
      combined.artworks,
    );

    const ids = combined.artworks.map((artwork: { id: number }) => artwork.id);

    expect(new Set(ids).size).toBe(6);
  });

  it("finds artworks by artist name", async () => {
    const result = await fetchArtworks("sargent");

    expect(result.totalCount).toBeGreaterThan(0);

    expect(result.artworks).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: 12072,
          title: "Egyptian Woman",
          artist_display: "John Singer Sargent",
        }),
      ]),
    );
  });
});
