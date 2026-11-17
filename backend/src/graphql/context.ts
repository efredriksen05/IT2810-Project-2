import type { Db } from "mongodb";
import { authenticateUser } from "../utils/auth.js";

export type Context = {
  userId: string | null;
};

export async function createContext(
  db: Db,
  authorization?: string,
): Promise<Context> {
  return {
    userId: await authenticateUser(db, authorization),
  };
}
