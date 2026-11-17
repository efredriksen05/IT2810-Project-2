import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ApolloServer } from "@apollo/server";
import { MongoClient, ObjectId } from "mongodb";
import { randomUUID } from "node:crypto";
import { typeDefs } from "../src/graphql/typeDefs.js";
import { createResolvers } from "../src/graphql/resolvers/index.js";

type TestContext = {
  userId: string | null;
};

const client = new MongoClient(
  process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27018",
  {
    serverSelectionTimeoutMS: 5000,
    connectTimeoutMS: 5000,
  },
);

const database = client.db(`artex_gallery_test_${randomUUID()}`);

const ownerId = new ObjectId();
const otherUserId = new ObjectId();
const galleryId = new ObjectId();
const emptyGalleryId = new ObjectId();

const server = new ApolloServer<TestContext>({
  typeDefs,
  resolvers: createResolvers(database),
});

beforeAll(async () => {
  await client.connect();

  await database.collection("met_artworks").insertMany([
    { id: 30, title: "Third artwork" },
    { id: 10, title: "First artwork" },
    { id: 20, title: "Second artwork" },
    { id: 40, title: "Artwork outside the gallery" },
  ]);

  await database.collection("galleries").insertMany([
    {
      _id: galleryId,
      userId: ownerId,
      title: "Test gallery",
      artworkIds: [30, 10, 20],
    },
    {
      _id: emptyGalleryId,
      userId: ownerId,
      title: "Empty gallery",
      artworkIds: [],
    },
  ]);

  await server.start();
}, 15000);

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

const galleryQuery = `
  query GetGallery($id: ID!, $limit: Int!, $offset: Int!) {
    gallery(id: $id, limit: $limit, offset: $offset) {
      id
      title
      totalCount
      artworks {
        id
        title
      }
    }
  }
`;

describe("Gallery API", () => {
  it("returns the owner's gallery with artworks ordered by ID", async () => {
    const response = await server.executeOperation(
      {
        query: galleryQuery,
        variables: {
          id: galleryId.toString(),
          limit: 10,
          offset: 0,
        },
      },
      {
        contextValue: { userId: ownerId.toString() },
      },
    );

    if (response.body.kind !== "single") {
      throw new Error("Expected a single GraphQL response");
    }

    expect(response.body.singleResult.errors).toBeUndefined();
    expect(response.body.singleResult.data?.gallery).toEqual({
      id: galleryId.toString(),
      title: "Test gallery",
      totalCount: 3,
      artworks: [
        { id: 10, title: "First artwork" },
        { id: 20, title: "Second artwork" },
        { id: 30, title: "Third artwork" },
      ],
    });
  });

  it("paginates gallery artworks while keeping the total count", async () => {
    const pages = [];

    for (const offset of [0, 2]) {
      const response = await server.executeOperation(
        {
          query: galleryQuery,
          variables: {
            id: galleryId.toString(),
            limit: 2,
            offset,
          },
        },
        {
          contextValue: { userId: ownerId.toString() },
        },
      );

      if (response.body.kind !== "single") {
        throw new Error("Expected a single GraphQL response");
      }

      expect(response.body.singleResult.errors).toBeUndefined();
      pages.push(response.body.singleResult.data?.gallery);
    }

    expect(pages).toEqual([
      {
        id: galleryId.toString(),
        title: "Test gallery",
        totalCount: 3,
        artworks: [
          { id: 10, title: "First artwork" },
          { id: 20, title: "Second artwork" },
        ],
      },
      {
        id: galleryId.toString(),
        title: "Test gallery",
        totalCount: 3,
        artworks: [{ id: 30, title: "Third artwork" }],
      },
    ]);
  });

  it("does not expose another user's gallery", async () => {
    const response = await server.executeOperation(
      {
        query: galleryQuery,
        variables: {
          id: galleryId.toString(),
          limit: 10,
          offset: 0,
        },
      },
      {
        contextValue: { userId: otherUserId.toString() },
      },
    );

    if (response.body.kind !== "single") {
      throw new Error("Expected a single GraphQL response");
    }

    expect(response.body.singleResult.errors).toBeUndefined();
    expect(response.body.singleResult.data?.gallery).toBeNull();
  });

  it("requires an authenticated user", async () => {
    const response = await server.executeOperation(
      {
        query: galleryQuery,
        variables: {
          id: galleryId.toString(),
          limit: 10,
          offset: 0,
        },
      },
      {
        contextValue: { userId: null },
      },
    );

    if (response.body.kind !== "single") {
      throw new Error("Expected a single GraphQL response");
    }

    expect(response.body.singleResult.data?.gallery).toBeNull();
    expect(response.body.singleResult.errors).toEqual([
      expect.objectContaining({
        message: "You must be logged in",
      }),
    ]);
  });

  it("returns an empty list and zero count for an empty gallery", async () => {
    const response = await server.executeOperation(
      {
        query: galleryQuery,
        variables: {
          id: emptyGalleryId.toString(),
          limit: 10,
          offset: 0,
        },
      },
      {
        contextValue: { userId: ownerId.toString() },
      },
    );

    if (response.body.kind !== "single") {
      throw new Error("Expected a single GraphQL response");
    }

    expect(response.body.singleResult.errors).toBeUndefined();
    expect(response.body.singleResult.data?.gallery).toEqual({
      id: emptyGalleryId.toString(),
      title: "Empty gallery",
      totalCount: 0,
      artworks: [],
    });
  });

  it.each([
    ["a nonexistent gallery", new ObjectId().toString()],
    ["an invalid gallery ID", "invalid-id"],
  ])("returns null for %s", async (_description, id) => {
    const response = await server.executeOperation(
      {
        query: galleryQuery,
        variables: {
          id,
          limit: 10,
          offset: 0,
        },
      },
      {
        contextValue: { userId: ownerId.toString() },
      },
    );

    if (response.body.kind !== "single") {
      throw new Error("Expected a single GraphQL response");
    }

    expect(response.body.singleResult.errors).toBeUndefined();
    expect(response.body.singleResult.data?.gallery).toBeNull();
  });

  it.each([
    { limit: 0, offset: 0 },
    { limit: 101, offset: 0 },
    { limit: 2, offset: -1 },
  ])(
    "rejects invalid pagination: limit=$limit, offset=$offset",
    async ({ limit, offset }) => {
      const response = await server.executeOperation(
        {
          query: galleryQuery,
          variables: {
            id: galleryId.toString(),
            limit,
            offset,
          },
        },
        {
          contextValue: { userId: ownerId.toString() },
        },
      );

      if (response.body.kind !== "single") {
        throw new Error("Expected a single GraphQL response");
      }

      expect(response.body.singleResult.data?.gallery).toBeNull();
      expect(response.body.singleResult.errors).toEqual([
        expect.objectContaining({
          message: "Invalid pagination parameters",
        }),
      ]);
    },
  );
});
