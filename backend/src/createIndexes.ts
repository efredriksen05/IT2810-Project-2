import type { Db } from "mongodb";

export async function createIndexes(db: Db) {
  await db.collection("met_artworks").createIndex({ id: 1 });
  await db.collection("galleries").createIndex({ userId: 1 });
  await db.collection("users").createIndex({ username: 1 }, { unique: true });
}
