import type { Db, ObjectId } from "mongodb";
import type { UserDocument } from "../../types/documents.js";

// Saves a user's profile or cover image, or removes it when image is null.
// Returns the updated user, or null if the user does not exist.
export function updateUserImage(
  db: Db,
  userId: ObjectId,
  field: "profileImage" | "coverImage",
  image: string | null,
) {
  return db
    .collection<UserDocument>("users")
    .findOneAndUpdate(
      { _id: userId },
      { $set: { [field]: image } },
      { returnDocument: "after" },
    );
}
