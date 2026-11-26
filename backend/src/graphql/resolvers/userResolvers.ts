import { GraphQLError } from "graphql";
import { hashPassword, verifyPassword } from "../../utils/password.js";
import { createToken } from "../../utils/token.js";

import type { Db } from "mongodb";
import type { Context } from "../context.js";
import type { UserDocument } from "../../types/documents.js";

import { requireUserId } from "../../validation/identity.js";
import { toUser, toUserIdentity } from "../../features/users/mapping.js";
import { updateUserImage } from "../../features/users/profileImages.js";
import { isTestUser } from "../../features/users/testUser.js";

// Creates GraphQL resolvers for user authentication and profile management
export function createUserResolvers(db: Db) {
  return {
    // Deletes the account only after its galleries have been removed successfully.
    deleteAccount: async (
      _parent: unknown,
      _args: unknown,
      context: Context,
    ) => {
      const userId = requireUserId(context);
      const users = db.collection<UserDocument>("users");
      const user = await users.findOne({ _id: userId });
      if (!user) {
        throw new GraphQLError("User not found");
      }

      if (isTestUser(user)) {
        throw new GraphQLError("The test account cannot be deleted");
      }

      // Keep the account available for retry if removing galleries fails.
      await db.collection("galleries").deleteMany({ userId });
      const result = await users.deleteOne({ _id: userId });
      if (result.deletedCount !== 1) {
        throw new GraphQLError("User not found");
      }
      return true;
    },

    // Returns the currently authenticated user.
    me: async (_parent: unknown, _args: unknown, context: Context) => {
      const userId = requireUserId(context);

      const user = await db.collection<UserDocument>("users").findOne({
        _id: userId,
      });

      if (!user) {
        throw new GraphQLError("User not found");
      }

      return toUser(user);
    },

    // Updates the authenticated user's cover image
    updateCoverImage: async (
      _parent: unknown,
      args: { image: string | null },
      context: Context,
    ) => {
      // Validates and updates the cover image
      const user = await updateUserImage(db, context, "coverImage", args.image);
      return toUser(user);
    },

    // Updates the authenticated user's profile image
    updateProfileImage: async (
      _parent: unknown,
      args: { image: string | null },
      context: Context,
    ) => {
      // Validates and updates the profile image
      const user = await updateUserImage(
        db,
        context,
        "profileImage",
        args.image,
      );
      return toUser(user);
    },

    // Authenticates a user and returns an access token
    login: async (
      _parent: unknown,
      args: { username: string; password: string },
    ) => {
      // Normalizes the username before searching
      const username = args.username.trim().toLowerCase();

      // Finds the user by username
      const user = await db
        .collection<UserDocument>("users")
        .findOne({ username });

      // Rejects unknown users or accounts without a valid password hash
      if (!user || typeof user.passwordHash !== "string") {
        throw new GraphQLError("Incorrect username or password");
      }

      // Verifies the password against the stored hash
      const passwordIsCorrect = await verifyPassword(
        args.password,
        user.passwordHash,
      );

      if (!passwordIsCorrect) {
        throw new GraphQLError("Incorrect username or password");
      }

      // Creates an authentication token for the user
      const token = createToken(user._id.toString());

      // Returns basic user information and the token
      return {
        user: toUserIdentity(user),
        token,
      };
    },

    // Registers a new user account
    register: async (
      _parent: unknown,
      args: { username: string; password: string },
    ) => {
      const displayUsername = args.username.trim();
      const username = args.username.trim().toLowerCase();

      // Validates the username length
      if (username.length < 3 || username.length > 20) {
        throw new GraphQLError("Username must be between 3 and 20 characters");
      }

      // Validates the password length
      if (args.password.length < 8 || args.password.length > 100) {
        throw new GraphQLError("Password must be between 8 and 100 characters");
      }

      const users = db.collection<UserDocument>("users");

      // Checks whether the username is already taken
      const existing = await users.findOne({ username });

      if (existing) {
        throw new GraphQLError("Username is already taken");
      }

      // Hashes the password before storing it
      const passwordHash = await hashPassword(args.password);

      try {
        // Saves the new user in MongoDB
        const result = await users.insertOne({
          username,
          displayUsername,
          passwordHash,
          createdAt: new Date(),
        });

        // Returns the newly created user's identity
        return {
          id: result.insertedId.toString(),
          username: displayUsername,
        };
      } catch (err: unknown) {
        // Handles duplicate usernames caused by concurrent registrations
        if (
          typeof err === "object" &&
          err !== null &&
          "code" in err &&
          err.code === 11000
        ) {
          throw new GraphQLError("Username is already taken");
        }
        // Rethrows unexpected database errors
        throw err;
      }
    },
  };
}
