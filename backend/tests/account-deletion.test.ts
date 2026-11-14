import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ApolloServer } from "@apollo/server";
import { MongoClient, ObjectId, type Db } from "mongodb";
import { randomUUID } from "node:crypto";
import { typeDefs } from "../src/graphql/typeDefs.js";
import { createResolvers } from "../src/graphql/resolvers/index.js";
import { createUserResolvers } from "../src/graphql/resolvers/userResolvers.js";
import { authenticateUser } from "../src/utils/auth.js";
import { createToken } from "../src/utils/token.js";

process.env.JWT_SECRET = "account-deletion-test-secret";
const client = new MongoClient(
  process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27018",
  { serverSelectionTimeoutMS: 5000 },
);
const database = client.db(`artex_delete_test_${randomUUID()}`);
const userId = new ObjectId();
const otherId = new ObjectId();
const server = new ApolloServer<{ userId: string | null }>({
  typeDefs,
  resolvers: createResolvers(database),
});

beforeAll(async () => {
  await client.connect();
  await server.start();
}, 15000);
beforeEach(async () => {
  await database.collection("users").deleteMany({});
  await database.collection("galleries").deleteMany({});
  await database.collection("met_artworks").deleteMany({});
  await database.collection("users").insertMany([
    { _id: userId, username: "alice" },
    { _id: otherId, username: "bob" },
  ]);
  await database.collection("galleries").insertMany([
    { userId, title: "First", artworkIds: [1] },
    { userId, title: "Second", artworkIds: [1] },
    { userId: otherId, title: "Other user's gallery", artworkIds: [1] },
  ]);
  await database
    .collection("met_artworks")
    .insertOne({ id: 1, title: "Shared artwork" });
});
afterAll(async () => {
  try {
    await server.stop();
    await database.dropDatabase();
  } finally {
    await client.close();
  }
}, 15000);

async function deleteAccount(
  authenticatedId: string | null = userId.toString(),
) {
  const response = await server.executeOperation(
    { query: "mutation { deleteAccount }" },
    { contextValue: { userId: authenticatedId } },
  );
  if (response.body.kind !== "single")
    throw new Error("Expected a single response");
  return response.body.singleResult;
}

describe("Account deletion", () => {
  it("removes the current user and all their galleries without affecting other users or artworks", async () => {
    const response = await deleteAccount();
    expect(response.errors).toBeUndefined();
    expect(response.data?.deleteAccount).toBe(true);
    expect(
      await database.collection("users").findOne({ _id: userId }),
    ).toBeNull();
    expect(
      await database.collection("galleries").countDocuments({ userId }),
    ).toBe(0);
    expect(
      await database.collection("users").findOne({ _id: otherId }),
    ).not.toBeNull();
    expect(
      await database
        .collection("galleries")
        .countDocuments({ userId: otherId }),
    ).toBe(1);
    expect(await database.collection("met_artworks").countDocuments({})).toBe(
      1,
    );
  });

  it("deletes an account with no galleries", async () => {
    await database.collection("galleries").deleteMany({ userId });
    expect((await deleteAccount()).data?.deleteAccount).toBe(true);
    expect(
      await database.collection("users").findOne({ _id: userId }),
    ).toBeNull();
  });

  it.each([null, "invalid-id"])(
    "rejects unauthenticated or invalid user IDs (%s)",
    async (id) => {
      expect((await deleteAccount(id)).errors?.[0].message).toBe(
        "You must be logged in",
      );
      expect(await database.collection("users").countDocuments({})).toBe(2);
      expect(await database.collection("galleries").countDocuments({})).toBe(3);
    },
  );

  it("rejects deletion for a missing account", async () => {
    expect(
      (await deleteAccount(new ObjectId().toString())).errors?.[0].message,
    ).toBe("User not found");
    expect(await database.collection("galleries").countDocuments({})).toBe(3);
  });

  it("rejects the deleted user's previously valid token", async () => {
    const token = createToken(userId.toString());
    expect(await authenticateUser(database, `Bearer ${token}`)).toBe(
      userId.toString(),
    );
    await deleteAccount();
    expect(await authenticateUser(database, `Bearer ${token}`)).toBeNull();
    expect(
      await authenticateUser(
        database,
        `Bearer ${createToken(otherId.toString())}`,
      ),
    ).toBe(otherId.toString());
    expect(await authenticateUser(database, "Bearer invalid-token")).toBeNull();
  });

  it("keeps the account and reports failure if galleries could not be removed", async () => {
    const failingDb = {
      collection: (name: string) =>
        name === "galleries"
          ? {
              deleteMany: async () => {
                throw new Error("Database unavailable");
              },
            }
          : database.collection(name),
    } as unknown as Db;
    await expect(
      createUserResolvers(failingDb).deleteAccount(
        null,
        {},
        { userId: userId.toString() },
      ),
    ).rejects.toThrow("Database unavailable");
    expect(
      await database.collection("users").findOne({ _id: userId }),
    ).not.toBeNull();
    expect(
      await database.collection("galleries").countDocuments({ userId }),
    ).toBe(2);
  });
});
