import { ObjectId, type Db } from "mongodb";
import { verifyToken } from "./token.js";

// A valid token only authenticates an account that still exists.
export async function authenticateUser(
  db: Db,
  authorization?: string,
): Promise<string | null> {
  // Requires a bearer token in the Authorization header
  if (!authorization?.startsWith("Bearer ")) return null;

  // Verifies the token and extracts the user ID
  let userId: string;
  try {
    userId = verifyToken(authorization.slice(7));
  } catch {
    // Treats expired or invalid tokens as unauthenticated requests
    return null;
  }

  // Validates the user ID before converting it to a MongoDB ObjectId
  if (!ObjectId.isValid(userId)) return null;

  // Checks that the account still exists, fetching only its ID
  const user = await db
    .collection("users")
    .findOne({ _id: new ObjectId(userId) }, { projection: { _id: 1 } });

  // Rejects tokens belonging to deleted accounts
  return user ? userId : null;
}
