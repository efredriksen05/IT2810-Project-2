import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ApolloServer } from "@apollo/server";
import { MongoClient, ObjectId } from "mongodb";
import { randomUUID } from "node:crypto";
import { typeDefs } from "../src/graphql/typeDefs.js";
import { createResolvers } from "../src/graphql/resolvers/index.js";
import { createIndexes } from "../src/createIndexes.js";
import { syncNormalizedFields } from "../src/features/artworks/normalizedFields.js";

// Unusual and invalid input sent straight to the GraphQL schema and resolvers,
// with a database made for this test. No running backend is needed.

type TestContext = { userId: string | null };

const client = new MongoClient(
  process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27018",
  { serverSelectionTimeoutMS: 5000, connectTimeoutMS: 5000 },
);
const database = client.db(`artex_edge_cases_test_${randomUUID()}`);
const server = new ApolloServer<TestContext>({
  typeDefs,
  resolvers: createResolvers(database),
  includeStacktraceInErrorResponses: false,
});

const userId = new ObjectId();
const galleryId = new ObjectId();
const asUser = { contextValue: { userId: userId.toString() } };

beforeAll(async () => {
  await client.connect();
  await database.collection("met_artworks").insertMany([
    {
      id: 1,
      title: "Mont Sainte-Victoire",
      artist_display: "Paul Cézanne",
      date_start: 1902,
      date_end: 1906,
    },
    {
      id: 2,
      title: "Water Lilies",
      artist_display: "Claude Monet",
      date_start: 1919,
      date_end: 1919,
    },
    {
      id: 3,
      title: "The Harvesters",
      artist_display: "Pieter Bruegel the Elder",
      date_start: 1565,
      date_end: 1565,
    },
    {
      id: 4,
      title: "Bridge over a Pond",
      artist_display: "Claude Monet",
      date_start: 1899,
      date_end: 1899,
    },
    {
      id: 5,
      title: "Untitled",
      artist_display: null,
      date_start: null,
      date_end: null,
    },
  ]);
  await createIndexes(database);
  await syncNormalizedFields(database);
  await database.collection("galleries").insertOne({
    _id: galleryId,
    userId,
    title: "Favourites",
    artworkIds: [1],
    createdAt: new Date(),
  });
  await server.start();
}, 20000);

afterAll(async () => {
  try {
    await server.stop();
  } finally {
    try {
      await database.dropDatabase();
    } finally {
      await client.close();
    }
  }
}, 15000);

// Runs a query and returns its data and errors
async function run(
  query: string,
  variables: Record<string, unknown> = {},
  options = asUser,
) {
  const response = await server.executeOperation({ query, variables }, options);
  if (response.body.kind !== "single") throw new Error("Expected one result");
  return response.body.singleResult;
}

const artworksQuery = `
  query Artworks($limit: Int!, $offset: Int!, $search: String, $dateFrom: Int, $dateTo: Int) {
    artworks(limit: $limit, offset: $offset, search: $search, dateFrom: $dateFrom, dateTo: $dateTo) {
      totalCount
      artworks { id }
    }
  }
`;

async function searchIds(search: string) {
  const { data, errors } = await run(artworksQuery, {
    limit: 100,
    offset: 0,
    search,
  });
  expect(errors).toBeUndefined();
  const page = data?.artworks as { artworks: { id: number }[] };
  return page.artworks.map(({ id }) => id).sort();
}

describe("invalid pagination", () => {
  it.each([
    ["a limit of 0", 0, 0],
    ["a limit over 100", 101, 0],
    ["a negative offset", 12, -1],
  ])(
    "rejects %s as bad user input without a stack trace",
    async (_name, limit, offset) => {
      const { data, errors } = await run(artworksQuery, { limit, offset });
      expect(data).toBeNull();
      expect(errors).toEqual([
        expect.objectContaining({
          message: "Invalid pagination parameters",
          extensions: { code: "BAD_USER_INPUT" },
        }),
      ]);
    },
  );

  it("returns an empty page but the full count past the last page", async () => {
    const { data } = await run(artworksQuery, { limit: 12, offset: 1000 });
    expect(data?.artworks).toEqual({ totalCount: 5, artworks: [] });
  });
});

describe("unusual searches", () => {
  it("finds words with or without accents", async () => {
    expect(await searchIds("cezanne")).toEqual([1]);
    expect(await searchIds("CÉZANNE")).toEqual([1]);
  });

  it("handles a very long search without failing", async () => {
    const search = Array.from({ length: 500 }, () => "monet").join(" ");
    expect(await searchIds(search)).toEqual([2, 4]);
  });

  it.each([
    [".*"],
    ["()[]{}"],
    ["🎨"],
    ['{"$gt": ""}'],
    ["'; db.dropDatabase(); //"],
    ["<script>alert(1)</script>"],
  ])("treats %j as plain text and finds nothing", async (search) => {
    expect(await searchIds(search)).toEqual([]);
  });

  it("still has every artwork after the searches above", async () => {
    const { data } = await run(artworksQuery, { limit: 100, offset: 0 });
    expect((data?.artworks as { totalCount: number }).totalCount).toBe(5);
  });
});

describe("empty filter values", () => {
  it("ignores empty or blank values instead of matching nothing", async () => {
    const { data, errors } = await run(
      `{
        artworks(limit: 100, offset: 0, artists: [""], origins: [" "], artPeriods: ["", "  "]) {
          totalCount
        }
      }`,
    );
    expect(errors).toBeUndefined();
    expect((data?.artworks as { totalCount: number }).totalCount).toBe(5);
  });
});

describe("unusual year ranges", () => {
  it("treats a range given backwards like the normal one", async () => {
    const normal = await run(artworksQuery, {
      limit: 100,
      offset: 0,
      dateFrom: 1800,
      dateTo: 1910,
    });
    const backwards = await run(artworksQuery, {
      limit: 100,
      offset: 0,
      dateFrom: 1910,
      dateTo: 1800,
    });
    expect(backwards.data).toEqual(normal.data);
    expect((normal.data?.artworks as { totalCount: number }).totalCount).toBe(
      2,
    );
  });

  it("leaves out artworks without a year when a range is chosen", async () => {
    const { data } = await run(artworksQuery, {
      limit: 100,
      offset: 0,
      dateFrom: -100000,
      dateTo: 100000,
    });
    expect((data?.artworks as { totalCount: number }).totalCount).toBe(4);
  });
});

describe("IDs that do not exist", () => {
  it("returns null for an artwork that does not exist", async () => {
    const { data, errors } = await run(`{ artwork(id: 999999) { id } }`);
    expect(errors).toBeUndefined();
    expect(data?.artwork).toBeNull();
  });

  it("rejects an artwork ID that is not a whole number", async () => {
    const { errors } = await run(`{ artwork(id: "abc") { id } }`);
    expect(errors?.[0]?.extensions?.code).toBe("GRAPHQL_VALIDATION_FAILED");
  });

  it("returns null for a gallery ID that is malformed or unknown", async () => {
    const query = `query ($id: ID!) { gallery(id: $id, limit: 12, offset: 0) { id } }`;
    for (const id of ["not-an-id", new ObjectId().toString()]) {
      const { data, errors } = await run(query, { id });
      expect(errors).toBeUndefined();
      expect(data?.gallery).toBeNull();
    }
  });

  it.each([
    [
      "renameGallery",
      `mutation ($id: ID!) { renameGallery(galleryId: $id, title: "New") { id } }`,
    ],
    ["deleteGallery", `mutation ($id: ID!) { deleteGallery(galleryId: $id) }`],
    [
      "addArtworkToGallery",
      `mutation ($id: ID!) { addArtworkToGallery(galleryId: $id, artworkId: 2) { id } }`,
    ],
    [
      "removeArtworkFromGallery",
      `mutation ($id: ID!) { removeArtworkFromGallery(galleryId: $id, artworkId: 1) { id } }`,
    ],
  ])(
    "%s explains a malformed or unknown gallery ID",
    async (_name, mutation) => {
      const malformed = await run(mutation, { id: "not-an-id" });
      expect(malformed.errors?.[0]?.message).toBe("Invalid gallery");

      const unknown = await run(mutation, { id: new ObjectId().toString() });
      expect(unknown.errors?.[0]?.message).toBe("Gallery not found");
    },
  );

  it("leaves the real gallery unchanged after the failed changes", async () => {
    const gallery = await database
      .collection("galleries")
      .findOne({ _id: galleryId });
    expect(gallery).toMatchObject({ title: "Favourites", artworkIds: [1] });
  });
});

describe("unusual gallery titles", () => {
  it.each([[""], ["   "]])("rejects the empty title %j", async (title) => {
    const { errors } = await run(
      `mutation ($title: String!) { createGallery(title: $title) { id } }`,
      { title },
    );
    expect(errors?.[0]?.message).toBe("Gallery title cannot be empty");
  });

  it("keeps special characters in a title as plain text", async () => {
    const title = `<b>"Ma galerie" & 🎨</b>`;
    const { data } = await run(
      `mutation ($title: String!) { createGallery(title: $title) { title } }`,
      { title },
    );
    expect(data?.createGallery).toEqual({ title });
  });
});

it("pages profile galleries with batched covers and a smaller cold-cache payload", async () => {
  const profileUserId = new ObjectId();
  const options = { contextValue: { userId: profileUserId.toHexString() } };
  const fixtures = Array.from({ length: 30 }, (_, index) => ({
    _id: new ObjectId(),
    userId: profileUserId,
    title:
      index === 29
        ? "Long gallery title ".repeat(15).trim()
        : `Gallery ${index + 1}`,
    artworkIds:
      index === 29
        ? []
        : Array.from(
            { length: 20 },
            (_, artwork) => 1000 + index * 20 + artwork,
          ),
  }));
  const artworkFixtures = fixtures.flatMap(({ artworkIds }, index) =>
    artworkIds.slice(0, 3).map((id, position) => ({
      id,
      title: `Artwork ${id}`,
      image_url:
        index === 28 || position === 1
          ? null
          : `https://example.com/cover-${id}.webp`,
    })),
  );
  await database.collection("galleries").insertMany(fixtures);
  await database.collection("met_artworks").insertMany(artworkFixtures);

  const pageQuery = `
    query ProfilePage($offset: Int!) {
      profileGalleries(limit: 12, offset: $offset) {
        __typename
        totalCount
        galleries { __typename id title artworkCount coverImageUrls }
      }
    }
  `;
  const firstPage = await run(pageQuery, { offset: 0 }, options);
  const lastPage = await run(pageQuery, { offset: 24 }, options);
  expect(firstPage.errors).toBeUndefined();
  expect(lastPage.errors).toBeUndefined();
  expect(firstPage.data?.profileGalleries).toMatchObject({
    totalCount: 30,
    galleries: [
      { title: fixtures[29].title, artworkCount: 0, coverImageUrls: [] },
      { title: "Gallery 29", artworkCount: 20, coverImageUrls: [] },
      {
        title: "Gallery 28",
        artworkCount: 20,
        coverImageUrls: [
          "https://example.com/cover-1540.webp",
          "https://example.com/cover-1542.webp",
        ],
      },
      ...Array.from({ length: 9 }, (_, index) => ({
        title: `Gallery ${27 - index}`,
      })),
    ],
  });
  expect(lastPage.data?.profileGalleries).toMatchObject({
    totalCount: 30,
    galleries: Array.from({ length: 6 }, (_, index) => ({
      title: `Gallery ${6 - index}`,
    })),
  });
  const otherUser = new ObjectId();
  await database.collection("galleries").insertOne({
    userId: otherUser,
    title: "Private to the other user",
    artworkIds: [],
  });
  expect(
    (
      await run(
        pageQuery,
        { offset: 0 },
        {
          contextValue: { userId: otherUser.toHexString() },
        },
      )
    ).data?.profileGalleries,
  ).toMatchObject({
    totalCount: 1,
    galleries: [{ title: "Private to the other user" }],
  });

  // Reproduce the old profile's GraphQL reads with an empty client cache.
  const oldList = await run(
    "{ myGalleries { __typename id userId title artworkIds } }",
    {},
    options,
  );
  const oldCovers = await Promise.all(
    artworkFixtures.map(({ id }) =>
      run(
        "query Cover($id: Int!) { artwork(id: $id) { __typename id image_url } }",
        { id },
        options,
      ),
    ),
  );
  const oldResponses = [oldList, ...oldCovers];
  for (const response of oldResponses) expect(response.errors).toBeUndefined();
  const bytes = (response: unknown) =>
    Buffer.byteLength(JSON.stringify(response));
  const oldBytes = oldResponses.reduce(
    (sum, response) => sum + bytes(response),
    0,
  );
  const newBytes = bytes(firstPage);
  expect(newBytes).toBeLessThan(oldBytes);
  console.info(
    `Cold profile gallery load: ${oldResponses.length} queries / ${oldBytes} B before, 1 query / ${newBytes} B after (uncompressed GraphQL response bodies).`,
  );
});
