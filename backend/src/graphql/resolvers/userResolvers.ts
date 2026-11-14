import { ObjectId, type Db } from "mongodb";
import { GraphQLError } from "graphql";
import { hashPassword, verifyPassword } from "../../utils/password.js";
import { createToken } from "../../utils/token.js";

export function createUserResolvers(db: Db) {
  return {
    deleteAccount: async (
      _parent: unknown,
      _args: unknown,
      context: { userId: string | null },
    ) => {
      if (!context.userId || !ObjectId.isValid(context.userId)) {
        throw new GraphQLError("You must be logged in");
      }

      const userId = new ObjectId(context.userId);
      const users = db.collection("users");
      if (!(await users.findOne({ _id: userId }))) {
        throw new GraphQLError("User not found");
      }

      // Keep the account available for retry if removing galleries fails.
      await db.collection("galleries").deleteMany({ userId });
      const result = await users.deleteOne({ _id: userId });
      if (result.deletedCount !== 1) {
        throw new GraphQLError("User not found");
      }
      return true;
    },

    me: async (
      _parent: unknown,
      _args: unknown,
      context: { userId: string | null },
    ) => {
      if (!context.userId || !ObjectId.isValid(context.userId)) {
        throw new GraphQLError("You must be logged in");
      }

      const user = await db.collection("users").findOne({
        _id: new ObjectId(context.userId),
      });

      if (!user) {
        throw new GraphQLError("User not found");
      }

      return {
        id: user._id.toString(),
        username: user.username,
        profileImage: user.profileImage ?? null,
        coverImage: user.coverImage ?? null,
      };
    },

    //Cover Image
    updateCoverImage: async (
      _parent: unknown,
      args: { image: string | null },
      context: { userId: string | null },
    ) => {
      if (!context.userId) {
        throw new GraphQLError("You must be logged in");
      }

      if (!ObjectId.isValid(context.userId)) {
        throw new GraphQLError("Invalid user ID");
      }

      // Only accept JPEG, PNG and WebP
      if (
        args.image !== null &&
        !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(
          args.image,
        )
      ) {
        throw new GraphQLError("Invalid image format");
      }

      // Limit image size to approximately 2 MB
      if (
        args.image !== null &&
        Buffer.byteLength(args.image, "utf8") > 2_800_000
      ) {
        throw new GraphQLError("Image is too large");
      }

      const user = await db
        .collection("users")
        .findOneAndUpdate(
          { _id: new ObjectId(context.userId) },
          { $set: { coverImage: args.image } },
          { returnDocument: "after" },
        );

      if (!user) {
        throw new GraphQLError("User not found");
      }

      return {
        id: user._id.toString(),
        username: user.username,
        profileImage: user.profileImage ?? null,
        coverImage: user.coverImage,
      };
    },

    //Profile image
    updateProfileImage: async (
      _parent: unknown,
      args: { image: string | null },
      context: { userId: string | null },
    ) => {
      if (!context.userId) {
        throw new GraphQLError("You must be logged in");
      }

      if (!ObjectId.isValid(context.userId)) {
        throw new GraphQLError("Invalid user ID");
      }

      // Only accept JPEG, PNG and WebP images encoded as Base64
      if (
        args.image !== null &&
        !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(
          args.image,
        )
      ) {
        throw new GraphQLError("Invalid image format");
      }

      // Limit the image to approximately 2 MB
      if (
        args.image !== null &&
        Buffer.byteLength(args.image, "utf8") > 2_800_000
      ) {
        throw new GraphQLError("Image is too large");
      }

      const result = await db
        .collection("users")
        .findOneAndUpdate(
          { _id: new ObjectId(context.userId) },
          { $set: { profileImage: args.image } },
          { returnDocument: "after" },
        );

      if (!result) {
        throw new GraphQLError("User not found");
      }

      return {
        id: result._id.toString(),
        username: result.username,
        profileImage: result.profileImage,
      };
    },

    //Login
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

    // Register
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
