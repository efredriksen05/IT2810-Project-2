import type { Db, ObjectId } from "mongodb";
import type { UserDocument } from "../../types/documents.js";
import { deleteUserGalleries } from "../galleries/queries.js";

function users(db: Db) {
  return db.collection<UserDocument>("users");
}

// Finds a user by their ID
export function findUserById(db: Db, userId: ObjectId) {
  return users(db).findOne({ _id: userId });
}

// Finds a user by username. Usernames are stored in lowercase, so the given
// name must be lowercased first.
export function findUserByUsername(db: Db, username: string) {
  return users(db).findOne({ username });
}

// Saves a new user and returns their ID. displayUsername keeps the letter case
// the user typed, while username is used for lookups.
export async function createUser(
  db: Db,
  account: { username: string; displayUsername: string; passwordHash: string },
) {
  const result = await users(db).insertOne({
    ...account,
    createdAt: new Date(),
  });
  return result.insertedId;
}

// Deletes a user and their galleries, and returns whether the user existed.
// The galleries go first, so the account is still there to retry with if
// removing them fails.
export async function deleteUserAccount(db: Db, userId: ObjectId) {
  await deleteUserGalleries(db, userId);
  const result = await users(db).deleteOne({ _id: userId });
  return result.deletedCount === 1;
}

// Checks for MongoDB's duplicate key error, which the unique username index
// gives when two people register the same name at the same time
export function isDuplicateKeyError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}
