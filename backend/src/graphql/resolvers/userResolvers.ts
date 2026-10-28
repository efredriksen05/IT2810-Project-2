import type { Db } from "mongodb";
import { GraphQLError } from "graphql";
import { hashPassword, verifyPassword } from "../../utils/password.js";
import { createToken } from "../../utils/token.js";

export function createUserResolvers(db: Db) {
  return {
    login: async (
      _parent: unknown,
      args: { username: string; password: string },
    ) => {
      const username = args.username.trim().toLowerCase();

      const user = await db.collection("users").findOne({ username });

      if (!user || typeof user.passwordHash !== "string") {
        throw new GraphQLError("Incorrect username or password");
      }

      const passwordIsCorrect = await verifyPassword(
        args.password,
        user.passwordHash,
      );

      if (!passwordIsCorrect) {
        throw new GraphQLError("Incorrect username or password");
      }

      const token = createToken(user._id.toString());

      return {
        user: {
          id: user._id.toString(),
          username: user.username,
        },
        token,
      };
    },

    register: async (
      _parent: unknown,
      args: { username: string; password: string },
    ) => {
      const username = args.username.trim().toLowerCase();

      if (username.length < 3 || username.length > 20) {
        throw new GraphQLError("Username must be between 3 and 20 characters");
      }

      if (args.password.length < 8 || args.password.length > 100) {
        throw new GraphQLError("Password must be between 8 and 100 characters");
      }

      const users = db.collection("users");

      const existing = await users.findOne({ username });

      if (existing) {
        throw new GraphQLError("Username is already taken");
      }

      const passwordHash = await hashPassword(args.password);

      try {
        const result = await users.insertOne({
          username,
          passwordHash,
          createdAt: new Date(),
        });

        return {
          id: result.insertedId.toString(),
          username,
        };
      } catch (err: unknown) {
        if (
          typeof err === "object" &&
          err !== null &&
          "code" in err &&
          err.code === 11000
        ) {
          throw new GraphQLError("Username is already taken");
        }

        throw err;
      }
    },
  };
}
