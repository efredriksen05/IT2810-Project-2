import { ObjectId, type Db } from "mongodb";
import { verifyToken } from "./token.js";

// A valid token only authenticates an account that still exists.
export async function authenticateUser(
  db: Db,
  authorization?: string,
): Promise<string | null> {
  if (!authorization?.startsWith("Bearer ")) return null;
  let userId: string;
  try {
    userId = verifyToken(authorization.slice(7));
  } catch {
    return null;
  }
  if (!ObjectId.isValid(userId)) return null;
  const user = await db
    .collection("users")
    .findOne({ _id: new ObjectId(userId) }, { projection: { _id: 1 } });
  return user ? userId : null;
}
