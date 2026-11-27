import { GraphQLError } from "graphql";
import { hashPassword, verifyPassword } from "../../utils/password.js";
import { createToken } from "../../utils/token.js";

import type { Db } from "mongodb";
import type { Context } from "../context.js";

import { requireUserId } from "../../validation/identity.js";
import { validateCredentials } from "../../validation/credentials.js";
import { validateProfileImage } from "../../validation/profileImage.js";
import { toUser, toUserIdentity } from "../../features/users/mapping.js";
import {
  createUser,
  deleteUserAccount,
  findUserById,
  findUserByUsername,
  isDuplicateKeyError,
} from "../../features/users/accounts.js";
import { updateUserImage } from "../../features/users/profileImages.js";
import { isTestUser } from "../../features/users/testUser.js";

// Creates GraphQL resolvers for user authentication and profile management.
// The resolvers check who is logged in and validate the input; the database
// work is done in features/users.
export function createUserResolvers(db: Db) {
  // Validates and saves the authenticated user's profile or cover image
  async function saveImage(
    context: Context,
    field: "profileImage" | "coverImage",
    image: string | null,
  ) {
    const userId = requireUserId(context, {
      invalidMessage: "Invalid user ID",
    });
    validateProfileImage(image);

    const user = await updateUserImage(db, userId, field, image);
    if (!user) throw new GraphQLError("User not found");
    return toUser(user);
  }

  return {
    // Deletes the account and its galleries. The shared test account cannot
    // be deleted.
    deleteAccount: async (
      _parent: unknown,
      _args: unknown,
      context: Context,
    ) => {
      const userId = requireUserId(context);
      const user = await findUserById(db, userId);
      if (!user) {
        throw new GraphQLError("User not found");
      }

      if (isTestUser(user)) {
        throw new GraphQLError("The test account cannot be deleted");
      }

      if (!(await deleteUserAccount(db, userId))) {
        throw new GraphQLError("User not found");
      }
      return true;
    },

    // Returns the currently authenticated user
    me: async (_parent: unknown, _args: unknown, context: Context) => {
      const userId = requireUserId(context);
      const user = await findUserById(db, userId);

      if (!user) {
        throw new GraphQLError("User not found");
      }

      return toUser(user);
    },

    // Updates the authenticated user's cover image
    updateCoverImage: (
      _parent: unknown,
      args: { image: string | null },
      context: Context,
    ) => saveImage(context, "coverImage", args.image),

    // Updates the authenticated user's profile image
    updateProfileImage: (
      _parent: unknown,
      args: { image: string | null },
      context: Context,
    ) => saveImage(context, "profileImage", args.image),

    // Authenticates a user and returns an access token
    login: async (
      _parent: unknown,
      args: { username: string; password: string },
    ) => {
      const user = await findUserByUsername(
        db,
        args.username.trim().toLowerCase(),
      );

      // Gives the same message for an unknown user and a wrong password, so
      // the response does not reveal which usernames exist
      if (!user || typeof user.passwordHash !== "string") {
        throw new GraphQLError("Incorrect username or password");
      }

      if (!(await verifyPassword(args.password, user.passwordHash))) {
        throw new GraphQLError("Incorrect username or password");
      }

      return {
        user: toUserIdentity(user),
        token: createToken(user._id.toString()),
      };
    },

    // Registers a new user account
    register: async (
      _parent: unknown,
      args: { username: string; password: string },
    ) => {
      const displayUsername = args.username.trim();
      const username = displayUsername.toLowerCase();
      validateCredentials(username, args.password);

      if (await findUserByUsername(db, username)) {
        throw new GraphQLError("Username is already taken");
      }

      try {
        const id = await createUser(db, {
          username,
          displayUsername,
          passwordHash: await hashPassword(args.password),
        });
        return { id: id.toString(), username: displayUsername };
      } catch (error: unknown) {
        // Two registrations with the same name at once both pass the check
        // above, but the unique index lets only one of them through
        if (isDuplicateKeyError(error)) {
          throw new GraphQLError("Username is already taken");
        }
        throw error;
      }
    },
  };
}
