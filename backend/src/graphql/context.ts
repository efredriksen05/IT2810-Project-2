import type { Db } from "mongodb";
import { authenticateUser } from "../utils/auth.js";

// Data every resolver gets for a request. userId is null when the request is
// not from a logged-in user.
export type Context = {
  userId: string | null;
};

// Runs once per request and finds the user from the Authorization header
export async function createContext(
  db: Db,
  authorization?: string,
): Promise<Context> {
  return {
    userId: await authenticateUser(db, authorization),
  };
}
