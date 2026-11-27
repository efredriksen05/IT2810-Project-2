import type { Db } from "mongodb";
import { ARTWORK_COLLATION } from "./features/artworks/collation.js";

// Creates the indexes the queries rely on. Creating an existing index again
// does nothing, so this runs safely on every startup.
export async function createIndexes(db: Db) {
  const artworks = db.collection("met_artworks");
  const withCollation = { collation: ARTWORK_COLLATION };

  await artworks.createIndex({ id: 1 });

  // Search matches the start of stored lowercase words, which needs the plain
  // binary collation for the regex to use the index
  await artworks.createIndex({ "normalized.searchWords": 1 });

  // Filters compare normalized values with the same collation as the queries
  await Promise.all([
    artworks.createIndex({ "normalized.artist": 1 }, withCollation),
    artworks.createIndex({ "normalized.origins": 1 }, withCollation),
    artworks.createIndex({ "normalized.period": 1 }, withCollation),
    artworks.createIndex({ "normalized.country": 1 }, withCollation),
    artworks.createIndex({ "normalized.culture": 1 }, withCollation),
    artworks.createIndex(
      { "normalized.yearStart": 1, "normalized.yearEnd": 1 },
      withCollation,
    ),
  ]);

  // Each sort order has an index, so a page is read in order instead of
  // sorting every matching artwork in memory
  await Promise.all([
    artworks.createIndex({ "normalized.titleSort": 1, id: 1 }, withCollation),
    artworks.createIndex({ "normalized.titleSort": 1, id: -1 }, withCollation),
    artworks.createIndex(
      { "normalized.artistUnknown": 1, "normalized.artistSort": 1, id: 1 },
      withCollation,
    ),
    artworks.createIndex(
      { "normalized.artistUnknown": 1, "normalized.artistSort": -1, id: 1 },
      withCollation,
    ),
    artworks.createIndex(
      { "normalized.dateUnknown": 1, date_start: 1, id: 1 },
      withCollation,
    ),
    artworks.createIndex(
      { "normalized.dateUnknown": 1, date_start: -1, id: 1 },
      withCollation,
    ),
  ]);

  await db.collection("galleries").createIndex({ userId: 1 });
  await db.collection("galleries").createIndex({ userId: 1, _id: -1 });
  await db.collection("users").createIndex({ username: 1 }, { unique: true });
}
