import { ApolloServer } from "@apollo/server";
import { ObjectId, type Db } from "mongodb";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { typeDefs } from "../src/graphql/typeDefs.js";
import { createResolvers } from "../src/graphql/resolvers/index.js";

describe("Profile image removal API", () => {
  const userId = new ObjectId();
  let user: {
    _id: ObjectId;
    username: string;
    profileImage: string | null;
    coverImage: string | null;
  };
  let server: ApolloServer<{ userId: string | null }>;
  const update = vi.fn();

  beforeEach(async () => {
    user = {
      _id: userId,
      username: "alice",
      profileImage: "profile.png",
      coverImage: "cover.png",
    };
    update.mockReset().mockImplementation(async (filter, change) => {
      expect(filter).toEqual({ _id: userId });
      Object.assign(user, change.$set);
      return { ...user };
    });
    const db = {
      collection: () => ({
        findOne: async () => ({ ...user }),
        findOneAndUpdate: update,
      }),
    } as unknown as Db;
    server = new ApolloServer({ typeDefs, resolvers: createResolvers(db) });
    await server.start();
  });

  afterEach(async () => {
    await server.stop();
  });

  it.each(["Profile", "Cover"])(
    "persists removal of the %s image independently",
    async (type) => {
      const field = type === "Profile" ? "profileImage" : "coverImage";
      const response = await server.executeOperation(
        {
          query: `mutation Remove($image: String) { update${type}Image(image: $image) { profileImage coverImage } }`,
          variables: { image: null },
        },
        { contextValue: { userId: userId.toString() } },
      );
      if (response.body.kind !== "single")
        throw new Error("Expected single response");
      expect(response.body.singleResult.errors).toBeUndefined();
      expect(update).toHaveBeenCalledExactlyOnceWith(
        { _id: userId },
        { $set: { [field]: null } },
        { returnDocument: "after" },
      );

      // Read again through the API to verify saved state, independently of mutation data.
      const reloaded = await server.executeOperation(
        { query: "{ me { profileImage coverImage } }" },
        { contextValue: { userId: userId.toString() } },
      );
      if (reloaded.body.kind !== "single")
        throw new Error("Expected single response");
      expect(reloaded.body.singleResult.errors).toBeUndefined();
      expect(reloaded.body.singleResult.data?.me).toEqual({
        profileImage: type === "Profile" ? null : "profile.png",
        coverImage: type === "Cover" ? null : "cover.png",
      });
    },
  );

  it.each(["Profile", "Cover"])(
    "requires authentication to remove the %s image",
    async (type) => {
      const response = await server.executeOperation(
        { query: `mutation { update${type}Image(image: null) { id } }` },
        { contextValue: { userId: null } },
      );
      if (response.body.kind !== "single")
        throw new Error("Expected single response");
      expect(response.body.singleResult.errors?.[0].message).toBe(
        "You must be logged in",
      );
      expect(update).not.toHaveBeenCalled();
    },
  );

  it.each(["Profile", "Cover"])(
    "rejects a missing %s image argument without updating saved images",
    async (type) => {
      const response = await server.executeOperation(
        { query: `mutation { update${type}Image { id } }` },
        { contextValue: { userId: userId.toString() } },
      );
      if (response.body.kind !== "single")
        throw new Error("Expected single response");
      expect(response.body.singleResult.errors?.[0].message).toBe(
        "Invalid image format",
      );
      expect(update).not.toHaveBeenCalled();
      expect(user.profileImage).toBe("profile.png");
      expect(user.coverImage).toBe("cover.png");
    },
  );

  it.each(["Profile", "Cover"])(
    "still rejects invalid %s image uploads",
    async (type) => {
      const response = await server.executeOperation(
        { query: `mutation { update${type}Image(image: "invalid") { id } }` },
        { contextValue: { userId: userId.toString() } },
      );
      if (response.body.kind !== "single")
        throw new Error("Expected single response");
      expect(response.body.singleResult.errors?.[0].message).toBe(
        "Invalid image format",
      );
      expect(update).not.toHaveBeenCalled();
    },
  );
});
