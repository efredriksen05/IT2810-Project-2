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

const database = client.db(`artex_gallery_mgmt_${randomUUID()}`);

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
      title: "Original title",
      artworkIds: [10, 20],
    },
    {
      _id: secondGalleryId,
      userId: otherUserId,
      title: "Another gallery",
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

describe("Gallery management API", () => {
  it("renames a gallery, trims the title and saves the change", async () => {
    const response = await server.executeOperation(
      {
        query: `
          mutation RenameGallery($galleryId: ID!, $title: String!) {
            renameGallery(galleryId: $galleryId, title: $title) {
              id
              title
              artworkIds
            }
          }
        `,
        variables: {
          galleryId: galleryId.toString(),
          title: "  Updated title  ",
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
    expect(response.body.singleResult.data?.renameGallery).toEqual({
      id: galleryId.toString(),
      title: "Updated title",
      artworkIds: [10, 20],
    });

    const savedGallery = await database
      .collection("galleries")
      .findOne({ _id: galleryId });

    expect(savedGallery?.title).toBe("Updated title");
    expect(savedGallery?.artworkIds).toEqual([10, 20]);
  });

  it.each(["", "   "])("rejects an empty gallery title: %j", async (title) => {
    const response = await server.executeOperation(
      {
        query: `
            mutation RenameGallery($galleryId: ID!, $title: String!) {
              renameGallery(galleryId: $galleryId, title: $title) {
                id
                title
              }
            }
          `,
        variables: {
          galleryId: galleryId.toString(),
          title,
        },
      },
      {
        contextValue: { userId: ownerId.toString() },
      },
    );

    if (response.body.kind !== "single") {
      throw new Error("Expected a single GraphQL response");
    }

    expect(response.body.singleResult.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          message: "Gallery title cannot be empty",
        }),
      ]),
    );

    const savedGallery = await database
      .collection("galleries")
      .findOne({ _id: galleryId });

    expect(savedGallery?.title).toBe("Original title");
  });

  it("prevents another user from renaming the gallery", async () => {
    const response = await server.executeOperation(
      {
        query: `
          mutation RenameGallery($galleryId: ID!, $title: String!) {
            renameGallery(galleryId: $galleryId, title: $title) {
              id
              title
            }
          }
        `,
        variables: {
          galleryId: galleryId.toString(),
          title: "Changed by another user",
        },
      },
      {
        contextValue: { userId: otherUserId.toString() },
      },
    );

    if (response.body.kind !== "single") {
      throw new Error("Expected a single GraphQL response");
    }

    expect(response.body.singleResult.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          message: "Gallery not found",
        }),
      ]),
    );

    const savedGallery = await database
      .collection("galleries")
      .findOne({ _id: galleryId });

    expect(savedGallery?.title).toBe("Original title");
    expect(savedGallery?.artworkIds).toEqual([10, 20]);
  });

  it("deletes the gallery without affecting artworks or other galleries", async () => {
    const artworksBefore = await database
      .collection("met_artworks")
      .find({})
      .sort({ id: 1 })
      .toArray();

    const otherGalleryBefore = await database
      .collection("galleries")
      .findOne({ _id: secondGalleryId });

    const response = await server.executeOperation(
      {
        query: `
          mutation DeleteGallery($galleryId: ID!) {
            deleteGallery(galleryId: $galleryId)
          }
        `,
        variables: {
          galleryId: galleryId.toString(),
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
    expect(response.body.singleResult.data?.deleteGallery).toBe(
      galleryId.toString(),
    );

    const deletedGallery = await database
      .collection("galleries")
      .findOne({ _id: galleryId });

    expect(deletedGallery).toBeNull();

    const artworksAfter = await database
      .collection("met_artworks")
      .find({})
      .sort({ id: 1 })
      .toArray();

    const otherGalleryAfter = await database
      .collection("galleries")
      .findOne({ _id: secondGalleryId });

    expect(artworksAfter).toEqual(artworksBefore);
    expect(otherGalleryAfter).toEqual(otherGalleryBefore);
  });

  it("prevents another user from deleting the gallery", async () => {
    const response = await server.executeOperation(
      {
        query: `
          mutation DeleteGallery($galleryId: ID!) {
            deleteGallery(galleryId: $galleryId)
          }
        `,
        variables: {
          galleryId: galleryId.toString(),
        },
      },
      {
        contextValue: { userId: otherUserId.toString() },
      },
    );

    if (response.body.kind !== "single") {
      throw new Error("Expected a single GraphQL response");
    }

    expect(response.body.singleResult.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          message: "Gallery not found",
        }),
      ]),
    );

    const savedGallery = await database
      .collection("galleries")
      .findOne({ _id: galleryId });

    expect(savedGallery?.title).toBe("Original title");
    expect(savedGallery?.artworkIds).toEqual([10, 20]);
  });

  it.each([
    {
      action: "rename",
      query: `
        mutation ManageGallery($galleryId: ID!) {
          renameGallery(galleryId: $galleryId, title: "New title") {
            id
          }
        }
      `,
    },
    {
      action: "delete",
      query: `
        mutation ManageGallery($galleryId: ID!) {
          deleteGallery(galleryId: $galleryId)
        }
      `,
    },
  ])("requires login to $action a gallery", async ({ query }) => {
    const response = await server.executeOperation(
      {
        query,
        variables: {
          galleryId: galleryId.toString(),
        },
      },
      {
        contextValue: { userId: null },
      },
    );

    if (response.body.kind !== "single") {
      throw new Error("Expected a single GraphQL response");
    }

    expect(response.body.singleResult.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          message: "You must be logged in",
        }),
      ]),
    );

    const savedGallery = await database
      .collection("galleries")
      .findOne({ _id: galleryId });

    expect(savedGallery?.title).toBe("Original title");
    expect(savedGallery?.artworkIds).toEqual([10, 20]);
  });

  it.each([
    ["rename", "invalid-id", "Invalid gallery"],
    ["delete", "invalid-id", "Invalid gallery"],
    ["rename", "000000000000000000000000", "Gallery not found"],
    ["delete", "000000000000000000000000", "Gallery not found"],
  ])("rejects %s for gallery ID %s", async (action, id, expectedError) => {
    const query =
      action === "rename"
        ? `
            mutation ManageGallery($galleryId: ID!) {
              renameGallery(galleryId: $galleryId, title: "New title") {
                id
              }
            }
          `
        : `
            mutation ManageGallery($galleryId: ID!) {
              deleteGallery(galleryId: $galleryId)
            }
          `;

    const response = await server.executeOperation(
      {
        query,
        variables: { galleryId: id },
      },
      {
        contextValue: { userId: ownerId.toString() },
      },
    );

    if (response.body.kind !== "single") {
      throw new Error("Expected a single GraphQL response");
    }

    expect(response.body.singleResult.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          message: expectedError,
        }),
      ]),
    );

    expect(await database.collection("galleries").countDocuments()).toBe(2);

    const savedGallery = await database
      .collection("galleries")
      .findOne({ _id: galleryId });

    expect(savedGallery?.title).toBe("Original title");
    expect(savedGallery?.artworkIds).toEqual([10, 20]);
  });
});
