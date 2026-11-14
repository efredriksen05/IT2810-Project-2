import type { Db } from "mongodb";
import { GraphQLError } from "graphql";
import type { Context } from "../../graphql/context.js";
import type { UserDocument } from "../../types/documents.js";
import { requireUserId } from "../../validation/identity.js";
import { validateProfileImage } from "../../validation/profileImage.js";

// Updates a user's profile or cover image in MongoDB
export async function updateUserImage(
  db: Db,
  context: Context,
  field: "profileImage" | "coverImage",
  image: string | null,
) {
  // Gets and validates the authenticated user's ID
  const userId = requireUserId(context, { invalidMessage: "Invalid user ID" });

  // Validates the provided image
  validateProfileImage(image);

  // Updates the selected image field and returns the updated user
  const user = await db
    .collection<UserDocument>("users")
    .findOneAndUpdate(
      { _id: userId },
      { $set: { [field]: image } },
      { returnDocument: "after" },
    );

  // Throws an error if the user does not exist
  if (!user) throw new GraphQLError("User not found");
  return user;
}
