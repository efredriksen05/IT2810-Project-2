import "dotenv/config";
import { MongoClient } from "mongodb";
import type { ArtworkDocument } from "../types/documents.js";

// Configures the MongoDB connection and source and test databases
const mongoUri = process.env.MONGODB_URI;

if (!mongoUri) {
  throw new Error("MONGODB_URI is missing");
}

const sourceDatabaseName = process.env.E2E_SOURCE_DB ?? "artex";
const targetDatabaseName = process.env.MONGODB_DB ?? "artex_e2e_test";

const ARTWORK_LIMIT = 50;

// Reserve IDs outside the Met catalogue for deterministic pagination fixtures.
const paginationArtworks: ArtworkDocument[] = Array.from(
  { length: 15 },
  (_, index) => ({
    id: 10_000_000 + index,
    title: `E2E Study ${String(index + 1).padStart(2, "0")}`,
    country: index < 14 ? "E2E Test Country" : "E2E Other Country",
  }),
);

const client = new MongoClient(mongoUri);

// Prepares a clean database with artwork data for E2E tests
async function seedE2eDatabase() {
  // Prevents the source database from being cleared
  if (sourceDatabaseName === targetDatabaseName) {
    throw new Error(
      "E2E source and target database cannot be the same database.",
    );
  }

  try {
    await client.connect();

    const sourceDatabase = client.db(sourceDatabaseName);
    const targetDatabase = client.db(targetDatabaseName);

    const sourceArtworks = sourceDatabase.collection("met_artworks");
    const targetArtworks = targetDatabase.collection("met_artworks");

    // Copies a consistent subset of artwork data into the test database
    const artworks = await sourceArtworks
      .find({}, { projection: { _id: 0 } })
      .sort({ id: 1 })
      .limit(ARTWORK_LIMIT)
      .toArray();

    // Stops if the source database contains no artworks
    if (artworks.length === 0) {
      throw new Error(
        `No artworks found in source database "${sourceDatabaseName}".`,
      );
    }
    // Removes data created by previous E2E test runs
    await Promise.all([
      targetDatabase.collection("users").deleteMany({}),
      targetDatabase.collection("galleries").deleteMany({}),
      targetArtworks.deleteMany({}),
    ]);

    // Inserts the selected artworks into the test database
    await targetArtworks.insertMany([...artworks, ...paginationArtworks]);

    console.log(
      `Seeded "${targetDatabaseName}" with ${artworks.length} artworks from "${sourceDatabaseName}" and ${paginationArtworks.length} pagination fixtures.`,
    );
  } finally {
    await client.close();
  }
}

// Runs the seed script and reports any errors
seedE2eDatabase().catch((error: unknown) => {
  console.error("Failed to seed E2E database:", error);
  process.exitCode = 1;
});
