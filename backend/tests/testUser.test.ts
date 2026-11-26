import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ApolloServer } from "@apollo/server";
import { MongoClient } from "mongodb";
import { randomUUID } from "node:crypto";
import { typeDefs } from "../src/graphql/typeDefs.js";
import { createResolvers } from "../src/graphql/resolvers/index.js";
import {
  SAMPLE_GALLERIES,
  TEST_USER,
  ensureTestUser,
} from "../src/features/users/testUser.js";
import { hashPassword, verifyPassword } from "../src/utils/password.js";
import { validateProfileImage } from "../src/validation/profileImage.js";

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
const [inspiration, masterpieces] = SAMPLE_GALLERIES as [
  (typeof SAMPLE_GALLERIES)[number],
  (typeof SAMPLE_GALLERIES)[number],
];
const [firstArtworkId, secondArtworkId] = inspiration.artworkIds;
const [masterpieceId] = masterpieces.artworkIds;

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
    { id: masterpieceId, title: "Masterpiece" },
    { id: 999_999_999, title: "Not in a sample gallery" },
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

async function sampleGalleries() {
  return galleries
    .find({}, { projection: { _id: 0, title: 1, artworkIds: 1 } })
    .sort({ title: 1 })
    .toArray();
}

describe("shared test user", () => {
  it("creates the account and the sample galleries with the artworks that exist", async () => {
    await ensureTestUser(database);

    const user = await testUser();
    expect(user.displayUsername).toBe(TEST_USER.displayUsername);
    expect(await verifyPassword(TEST_USER.password, user.passwordHash)).toBe(
      true,
    );
    expect(await galleries.countDocuments({ userId: user._id })).toBe(2);
    expect(await sampleGalleries()).toEqual([
      {
        title: inspiration.title,
        artworkIds: [firstArtworkId, secondArtworkId],
      },
      { title: masterpieces.title, artworkIds: [masterpieceId] },
    ]);
  });

  it("adds the profile and cover images only when they are missing", async () => {
    await ensureTestUser(database);
    const created = await testUser();
    expect(created.profileImage).toMatch(/^data:image\/webp;base64,/);
    expect(created.coverImage).toMatch(/^data:image\/webp;base64,/);
    expect(() => validateProfileImage(created.profileImage)).not.toThrow();
    expect(() => validateProfileImage(created.coverImage)).not.toThrow();

    const ownImage = "data:image/png;base64,AAAA";
    await users.updateOne(
      { _id: created._id },
      { $set: { profileImage: ownImage } },
    );
    await ensureTestUser(database);

    expect((await testUser()).profileImage).toBe(ownImage);
  });

  it("can run on every startup without duplicating anything", async () => {
    await ensureTestUser(database);
    await ensureTestUser(database);

    expect(await users.countDocuments({})).toBe(1);
    expect(await galleries.countDocuments({})).toBe(2);
  });

  it("keeps changes reviewers made to the sample galleries", async () => {
    await ensureTestUser(database);
    await galleries.updateOne(
      { title: inspiration.title },
      { $set: { artworkIds: [secondArtworkId] } },
    );

    await ensureTestUser(database);

    const gallery = await galleries.findOne({ title: inspiration.title });
    expect(gallery?.artworkIds).toEqual([secondArtworkId]);
  });

  it("fills a sample gallery again when it was emptied", async () => {
    await ensureTestUser(database);
    await galleries.updateMany({}, { $set: { artworkIds: [] } });

    await ensureTestUser(database);

    expect(await sampleGalleries()).toEqual([
      {
        title: inspiration.title,
        artworkIds: [firstArtworkId, secondArtworkId],
      },
      { title: masterpieces.title, artworkIds: [masterpieceId] },
    ]);
  });

  it("adds a sample gallery again after it was deleted", async () => {
    await ensureTestUser(database);
    await galleries.deleteOne({ title: masterpieces.title });

    await ensureTestUser(database);

    expect(await galleries.countDocuments({})).toBe(2);
  });

  it("sets the documented password on an existing account with that name", async () => {
    await users.insertOne({
      username: TEST_USER.username,
      displayUsername: TEST_USER.displayUsername,
      passwordHash: await hashPassword("12345678"),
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
        variables: {
          username: TEST_USER.displayUsername,
          password: TEST_USER.password,
        },
      },
      { contextValue: { userId: null } },
    );

    expect(response.body.kind).toBe("single");
    if (response.body.kind !== "single") return;
    expect(response.body.singleResult.errors).toBeUndefined();
    expect(response.body.singleResult.data).toMatchObject({
      login: { user: { username: TEST_USER.displayUsername } },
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
    expect(await galleries.countDocuments({ userId: user._id })).toBe(2);
  });
});
