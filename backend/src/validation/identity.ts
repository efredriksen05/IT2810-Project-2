import { ObjectId } from "mongodb";
import { GraphQLError } from "graphql";
import type { Context } from "../graphql/context.js";

// Validates and converts a string into a MongoDB ObjectId
export function parseObjectId(value: string, message: string) {
  if (!ObjectId.isValid(value)) throw new GraphQLError(message);
  return new ObjectId(value);
}

// Requires an authenticated user and returns their MongoDB ObjectId
export function requireUserId(
  context: Context,
  {
    missingMessage = "You must be logged in",
    invalidMessage = missingMessage,
  }: { missingMessage?: string; invalidMessage?: string } = {},
) {
  // Rejects requests without an authenticated user
  if (!context.userId) throw new GraphQLError(missingMessage);

  // Validates and converts the authenticated user's ID
  return parseObjectId(context.userId, invalidMessage);
}
