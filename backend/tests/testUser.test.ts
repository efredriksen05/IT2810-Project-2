import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ApolloServer } from "@apollo/server";
import { MongoClient } from "mongodb";
import { randomUUID } from "node:crypto";
import { typeDefs } from "../src/graphql/typeDefs.js";
import { createResolvers } from "../src/graphql/resolvers/index.js";
import {
  SAMPLE_GALLERY,
  TEST_USER,
  ensureTestUser,
} from "../src/features/users/testUser.js";
import { hashPassword, verifyPassword } from "../src/utils/password.js";

process.env.JWT_SECRET = "test-user-test-secret";
const client = new MongoClient(
  process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27018",
  { serverSelectionTimeoutMS: 5000 },
);
const database = client.db(`artex_test_user_${randomUUID()}`);
const users = database.collection("users");
const galleries = database.collection("galleries");
const server = new ApolloServer<{ userId: string | null }>({
  typeDefs,
  resolvers: createResolvers(database),
});

// Only some sample artworks exist, like in the smaller E2E database.
const [firstArtworkId, secondArtworkId] = SAMPLE_GALLERY.artworkIds;

beforeAll(async () => {
  await client.connect();
  await server.start();
}, 15000);
beforeEach(async () => {
  await users.deleteMany({});
  await galleries.deleteMany({});
  await database.collection("met_artworks").deleteMany({});
  await database.collection("met_artworks").insertMany([
    { id: firstArtworkId, title: "First sample" },
    { id: secondArtworkId, title: "Second sample" },
    { id: 999_999_999, title: "Not in the sample gallery" },
  ]);
});
afterAll(async () => {
  try {
    await server.stop();
    await database.dropDatabase();
  } finally {
    await client.close();
  }
}, 15000);

async function testUser() {
  const user = await users.findOne({ username: TEST_USER.username });
  if (!user) throw new Error("Test user is missing");
  return user;
}

describe("shared test user", () => {
  it("creates the account and a sample gallery with the artworks that exist", async () => {
    await ensureTestUser(database);

    const user = await testUser();
    expect(await verifyPassword(TEST_USER.password, user.passwordHash)).toBe(
      true,
    );
    const userGalleries = await galleries.find({ userId: user._id }).toArray();
    expect(userGalleries).toHaveLength(1);
    expect(userGalleries[0]).toMatchObject({
      title: SAMPLE_GALLERY.title,
      artworkIds: [firstArtworkId, secondArtworkId],
    });
  });

  it("can run on every startup without duplicating anything", async () => {
    await ensureTestUser(database);
    await ensureTestUser(database);

    expect(await users.countDocuments({ username: TEST_USER.username })).toBe(
      1,
    );
    expect(await galleries.countDocuments({})).toBe(1);
  });

  it("keeps changes reviewers made to the sample gallery", async () => {
    await ensureTestUser(database);
    const user = await testUser();
    await galleries.updateOne(
      { userId: user._id },
      { $set: { artworkIds: [secondArtworkId] } },
    );

    await ensureTestUser(database);

    const gallery = await galleries.findOne({ userId: user._id });
    expect(gallery?.artworkIds).toEqual([secondArtworkId]);
  });

  it("fills the sample gallery again when it was emptied", async () => {
    await ensureTestUser(database);
    await galleries.updateMany({}, { $set: { artworkIds: [] } });

    await ensureTestUser(database);

    expect(await galleries.countDocuments({})).toBe(1);
    const gallery = await galleries.findOne({});
    expect(gallery?.artworkIds).toEqual([firstArtworkId, secondArtworkId]);
  });

  it("adds the sample gallery again after it was deleted", async () => {
    await ensureTestUser(database);
    await galleries.deleteMany({});

    await ensureTestUser(database);

    expect(
      await galleries.countDocuments({ title: SAMPLE_GALLERY.title }),
    ).toBe(1);
  });

  it("restores the documented password if the name was taken", async () => {
    await users.insertOne({
      username: TEST_USER.username,
      passwordHash: await hashPassword("someone-else"),
    });
    const before = await testUser();

    await ensureTestUser(database);

    const after = await testUser();
    expect(after._id).toEqual(before._id);
    expect(await verifyPassword(TEST_USER.password, after.passwordHash)).toBe(
      true,
    );
  });

  it("logs in with the documented credentials", async () => {
    await ensureTestUser(database);

    const response = await server.executeOperation(
      {
        query: `mutation Login($username: String!, $password: String!) {
          login(username: $username, password: $password) { user { username } token }
        }`,
        variables: TEST_USER,
      },
      { contextValue: { userId: null } },
    );

    expect(response.body.kind).toBe("single");
    if (response.body.kind !== "single") return;
    expect(response.body.singleResult.errors).toBeUndefined();
    expect(response.body.singleResult.data).toMatchObject({
      login: { user: { username: TEST_USER.username } },
    });
  });

  it("refuses to delete the test account and keeps its galleries", async () => {
    await ensureTestUser(database);
    const user = await testUser();

    const response = await server.executeOperation(
      { query: "mutation { deleteAccount }" },
      { contextValue: { userId: user._id.toString() } },
    );

    expect(response.body.kind).toBe("single");
    if (response.body.kind !== "single") return;
    expect(response.body.singleResult.errors?.[0]?.message).toBe(
      "The test account cannot be deleted",
    );
    expect(await users.countDocuments({ _id: user._id })).toBe(1);
    expect(await galleries.countDocuments({ userId: user._id })).toBe(1);
  });
});
