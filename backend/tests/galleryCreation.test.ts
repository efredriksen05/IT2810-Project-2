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

const database = client.db(`artex_gallery_create_${randomUUID()}`);

const ownerId = new ObjectId();
const otherUserId = new ObjectId();
const galleryId = new ObjectId();
const otherGalleryId = new ObjectId();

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

  // Seed artworks that can be added to galleries.
  await database.collection("met_artworks").insertMany([
    {
      id: 10,
      title: "First artwork",
    },
    {
      id: 20,
      title: "Second artwork",
    },
  ]);

  // Seed galleries used by the add-artwork tests.
  await database.collection("galleries").insertMany([
    {
      _id: galleryId,
      userId: ownerId,
      title: "Owner gallery",
      artworkIds: [],
    },
    {
      _id: otherGalleryId,
      userId: otherUserId,
      title: "Other user's gallery",
      artworkIds: [],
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

const createGalleryMutation = `
  mutation CreateGallery($title: String!) {
    createGallery(title: $title) {
      id
      userId
      title
      artworkIds
    }
  }
`;

const addArtworkMutation = `
  mutation AddArtworkToGallery($galleryId: ID!, $artworkId: Int!) {
    addArtworkToGallery(
      galleryId: $galleryId
      artworkId: $artworkId
    ) {
      id
      userId
      title
      artworkIds
    }
  }
`;

describe("Gallery creation API", () => {
  it("creates a gallery for an authenticated user", async () => {
    const response = await server.executeOperation(
      {
        query: createGalleryMutation,
        variables: {
          title: "  My new gallery  ",
        },
      },
      {
        contextValue: {
          userId: ownerId.toString(),
        },
      },
    );

    if (response.body.kind !== "single") {
      throw new Error("Expected a single GraphQL response");
    }

    expect(response.body.singleResult.errors).toBeUndefined();

    const createdGallery = response.body.singleResult.data?.createGallery as
      | {
          id: string;
          userId: string;
          title: string;
          artworkIds: number[];
        }
      | undefined;

    expect(createdGallery).toEqual({
      id: expect.any(String),
      userId: ownerId.toString(),
      title: "My new gallery",
      artworkIds: [],
    });

    // Verify that the gallery is also persisted correctly in MongoDB.
    const storedGallery = await database.collection("galleries").findOne({
      _id: new ObjectId(createdGallery!.id),
    });

    expect(storedGallery).not.toBeNull();
    expect(storedGallery?.userId).toEqual(ownerId);
    expect(storedGallery?.title).toBe("My new gallery");
    expect(storedGallery?.artworkIds).toEqual([]);
    expect(storedGallery?.createdAt).toBeInstanceOf(Date);
  });

  it("requires authentication to create a gallery", async () => {
    const response = await server.executeOperation(
      {
        query: createGalleryMutation,
        variables: {
          title: "My gallery",
        },
      },
      {
        contextValue: {
          userId: null,
        },
      },
    );

    if (response.body.kind !== "single") {
      throw new Error("Expected a single GraphQL response");
    }

    expect(response.body.singleResult.errors).toEqual([
      expect.objectContaining({
        message: "You must be logged in to create a gallery",
      }),
    ]);

    // Only the two seeded galleries should still exist.
    expect(await database.collection("galleries").countDocuments()).toBe(2);
  });

  it.each(["", "   "])("rejects an empty gallery title: %j", async (title) => {
    const response = await server.executeOperation(
      {
        query: createGalleryMutation,
        variables: {
          title,
        },
      },
      {
        contextValue: {
          userId: ownerId.toString(),
        },
      },
    );

    if (response.body.kind !== "single") {
      throw new Error("Expected a single GraphQL response");
    }

    expect(response.body.singleResult.errors).toEqual([
      expect.objectContaining({
        message: "Gallery title cannot be empty",
      }),
    ]);

    // Invalid gallery creation should not persist anything new.
    expect(await database.collection("galleries").countDocuments()).toBe(2);
  });

  it("adds an artwork to the user's gallery", async () => {
    const response = await server.executeOperation(
      {
        query: addArtworkMutation,
        variables: {
          galleryId: galleryId.toString(),
          artworkId: 10,
        },
      },
      {
        contextValue: {
          userId: ownerId.toString(),
        },
      },
    );

    if (response.body.kind !== "single") {
      throw new Error("Expected a single GraphQL response");
    }

    expect(response.body.singleResult.errors).toBeUndefined();

    expect(response.body.singleResult.data?.addArtworkToGallery).toEqual({
      id: galleryId.toString(),
      userId: ownerId.toString(),
      title: "Owner gallery",
      artworkIds: [10],
    });

    // Verify that the new artwork ID was persisted.
    const storedGallery = await database.collection("galleries").findOne({
      _id: galleryId,
    });

    expect(storedGallery?.artworkIds).toEqual([10]);
  });

  it("prevents another user from adding artwork to the gallery", async () => {
    const response = await server.executeOperation(
      {
        query: addArtworkMutation,
        variables: {
          galleryId: galleryId.toString(),
          artworkId: 10,
        },
      },
      {
        contextValue: {
          userId: otherUserId.toString(),
        },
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

    // The owner's gallery must remain unchanged.
    const storedGallery = await database.collection("galleries").findOne({
      _id: galleryId,
    });

    expect(storedGallery?.artworkIds).toEqual([]);
  });

  it("does not add the same artwork more than once", async () => {
    for (let attempt = 0; attempt < 2; attempt++) {
      const response = await server.executeOperation(
        {
          query: addArtworkMutation,
          variables: {
            galleryId: galleryId.toString(),
            artworkId: 10,
          },
        },
        {
          contextValue: {
            userId: ownerId.toString(),
          },
        },
      );

      if (response.body.kind !== "single") {
        throw new Error("Expected a single GraphQL response");
      }

      expect(response.body.singleResult.errors).toBeUndefined();

      expect(response.body.singleResult.data?.addArtworkToGallery).toEqual({
        id: galleryId.toString(),
        userId: ownerId.toString(),
        title: "Owner gallery",
        artworkIds: [10],
      });
    }

    // $addToSet should ensure that duplicate artwork IDs are not stored.
    const storedGallery = await database.collection("galleries").findOne({
      _id: galleryId,
    });

    expect(storedGallery?.artworkIds).toEqual([10]);
  });
});
