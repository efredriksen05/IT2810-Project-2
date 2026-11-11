import "dotenv/config";
import { MongoClient } from "mongodb";

const mongoUri = process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017";

const sourceDatabaseName = process.env.E2E_SOURCE_DB ?? "artex";
const targetDatabaseName = process.env.MONGODB_DB ?? "artex_e2e_test";

const ARTWORK_LIMIT = 50;

const client = new MongoClient(mongoUri);

async function seedE2eDatabase() {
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

    // Start every E2E run without data created by previous test runs.
    await Promise.all([
      targetDatabase.collection("users").deleteMany({}),
      targetDatabase.collection("galleries").deleteMany({}),
      targetArtworks.deleteMany({}),
    ]);

    // Copy a small deterministic subset of real artwork data for the E2E tests.
    const artworks = await sourceArtworks
      .find({}, { projection: { _id: 0 } })
      .sort({ id: 1 })
      .limit(ARTWORK_LIMIT)
      .toArray();

    if (artworks.length === 0) {
      throw new Error(
        `No artworks found in source database "${sourceDatabaseName}".`,
      );
    }

    await targetArtworks.insertMany(artworks);

    console.log(
      `Seeded "${targetDatabaseName}" with ${artworks.length} artworks from "${sourceDatabaseName}".`,
    );
  } finally {
    await client.close();
  }
}

seedE2eDatabase().catch((error: unknown) => {
  console.error("Failed to seed E2E database:", error);
  process.exitCode = 1;
});
