import "dotenv/config";
import { MongoClient } from "mongodb";
import { syncNormalizedFields } from "../features/artworks/normalizedFields.js";

// Gets the MongoDB connection details from environment variables
const mongoUri = process.env.MONGODB_URI;
if (!mongoUri) {
  throw new Error("MONGODB_URI is missing");
}
const databaseName = process.env.MONGODB_DB ?? "artex";

// Only updates the database when the --write flag is provided
const applyUpdates = process.argv.includes("--write");

// Adds the derived search, filter and sort fields to every artwork that is
// missing them. The server does the same on startup.
async function run() {
  const client = new MongoClient(mongoUri!);
  try {
    await client.connect();
    const result = await syncNormalizedFields(client.db(databaseName), {
      write: applyUpdates,
    });

    console.log(
      applyUpdates
        ? `Updated ${result.updated} of ${result.outdated} artworks in "${databaseName}".`
        : `Dry run: ${result.outdated} artworks in "${databaseName}" need derived fields. Run again with --write to update them.`,
    );
  } finally {
    await client.close();
  }
}

// Runs the script and reports any errors
run().catch((error: unknown) => {
  console.error("Failed to sync derived artwork fields:", error);
  process.exitCode = 1;
});
