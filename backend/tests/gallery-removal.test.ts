import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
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

const database = client.db(`artex_gallery_removal_test_${randomUUID()}`);

const ownerId = new ObjectId();
const otherUserId = new ObjectId();
const galleryId = new ObjectId();
const secondGalleryId = new ObjectId();

const server = new ApolloServer<TestContext>({
  typeDefs,
  resolvers: createResolvers(database),
});

beforeAll(async () => {
  await client.connect();
  await server.start();
}, 15000);

beforeEach(async () => {
  await database.collection("galleries").deleteMany({});
  await database.collection("met_artworks").deleteMany({});

  await database.collection("met_artworks").insertMany([
    { id: 10, title: "First artwork" },
    { id: 20, title: "Second artwork" },
  ]);

  await database.collection("galleries").insertMany([
    {
      _id: galleryId,
      userId: ownerId,
      title: "Owner's gallery",
      artworkIds: [10, 20],
    },
    {
      _id: secondGalleryId,
      userId: otherUserId,
      title: "Another user's gallery",
      artworkIds: [10],
    },
  ]);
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

const removeArtworkMutation = `
  mutation RemoveArtwork($galleryId: ID!, $artworkId: Int!) {
    removeArtworkFromGallery(
      galleryId: $galleryId
      artworkId: $artworkId
    ) {
      id
      title
      artworkIds
    }
  }
`;

describe("Remove artwork from gallery API", () => {
  it("removes the artwork and persists the updated gallery", async () => {
    const response = await server.executeOperation(
      {
        query: removeArtworkMutation,
        variables: {
          galleryId: galleryId.toString(),
          artworkId: 10,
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
    expect(response.body.singleResult.data?.removeArtworkFromGallery).toEqual({
      id: galleryId.toString(),
      title: "Owner's gallery",
      artworkIds: [20],
    });

    const storedGallery = await database.collection("galleries").findOne({
      _id: galleryId,
    });

    expect(storedGallery?.artworkIds).toEqual([20]);
  });

  it("preserves the artwork in the catalogue and other galleries", async () => {
    const response = await server.executeOperation(
      {
        query: removeArtworkMutation,
        variables: {
          galleryId: galleryId.toString(),
          artworkId: 10,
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

    const updatedGallery = await database.collection("galleries").findOne({
      _id: galleryId,
    });
    const artwork = await database.collection("met_artworks").findOne({
      id: 10,
    });
    const otherGallery = await database.collection("galleries").findOne({
      _id: secondGalleryId,
    });

    expect(updatedGallery?.artworkIds).toEqual([20]);
    expect(artwork?.title).toBe("First artwork");
    expect(otherGallery?.artworkIds).toEqual([10]);
  });

  it("prevents another user from removing artworks", async () => {
    const response = await server.executeOperation(
      {
        query: removeArtworkMutation,
        variables: {
          galleryId: galleryId.toString(),
          artworkId: 10,
        },
      },
      {
        contextValue: { userId: otherUserId.toString() },
      },
    );

    if (response.body.kind !== "single") {
      throw new Error("Expected a single GraphQL response");
    }

    expect(response.body.singleResult.errors).toEqual([
      expect.objectContaining({
        message: "Gallery not found",
      }),
    ]);

    const storedGallery = await database.collection("galleries").findOne({
      _id: galleryId,
    });

    expect(storedGallery?.artworkIds).toEqual([10, 20]);
  });

  it("requires an authenticated user to remove artworks", async () => {
    const response = await server.executeOperation(
      {
        query: removeArtworkMutation,
        variables: {
          galleryId: galleryId.toString(),
          artworkId: 10,
        },
      },
      {
        contextValue: { userId: null },
      },
    );

    if (response.body.kind !== "single") {
      throw new Error("Expected a single GraphQL response");
    }

    expect(response.body.singleResult.errors).toEqual([
      expect.objectContaining({
        message: "You must be logged in",
      }),
    ]);

    const storedGallery = await database.collection("galleries").findOne({
      _id: galleryId,
    });

    expect(storedGallery?.artworkIds).toEqual([10, 20]);
  });

  it("handles repeated removal requests without changing other artworks", async () => {
    for (let attempt = 0; attempt < 2; attempt++) {
      const response = await server.executeOperation(
        {
          query: removeArtworkMutation,
          variables: {
            galleryId: galleryId.toString(),
            artworkId: 10,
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
      expect(response.body.singleResult.data?.removeArtworkFromGallery).toEqual(
        {
          id: galleryId.toString(),
          title: "Owner's gallery",
          artworkIds: [20],
        },
      );
    }

    const storedGallery = await database.collection("galleries").findOne({
      _id: galleryId,
    });

    expect(storedGallery?.artworkIds).toEqual([20]);
  });

  it("returns an empty gallery after removing all artworks", async () => {
    for (const artworkId of [10, 20]) {
      const response = await server.executeOperation(
        {
          query: removeArtworkMutation,
          variables: {
            galleryId: galleryId.toString(),
            artworkId,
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
    }

    const response = await server.executeOperation(
      {
        query: `
          query GetGallery($id: ID!) {
            gallery(id: $id, limit: 12, offset: 0) {
              id
              title
              totalCount
              artworks {
                id
              }
            }
          }
        `,
        variables: { id: galleryId.toString() },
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
      title: "Owner's gallery",
      totalCount: 0,
      artworks: [],
    });
  });

  it.each([
    ["invalid-id", "Invalid gallery"],
    [new ObjectId().toString(), "Gallery not found"],
  ])("rejects removal from gallery %s", async (id, message) => {
    const response = await server.executeOperation(
      {
        query: removeArtworkMutation,
        variables: {
          galleryId: id,
          artworkId: 10,
        },
      },
      {
        contextValue: { userId: ownerId.toString() },
      },
    );

    if (response.body.kind !== "single") {
      throw new Error("Expected a single GraphQL response");
    }

    expect(response.body.singleResult.errors).toEqual([
      expect.objectContaining({ message }),
    ]);

    const storedGallery = await database.collection("galleries").findOne({
      _id: galleryId,
    });

    expect(storedGallery?.artworkIds).toEqual([10, 20]);
  });
});
