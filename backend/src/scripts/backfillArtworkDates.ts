import { MongoClient } from "mongodb";
import { normalizeArtworkDates } from "../features/artworks/normalizeDates.js";

// Gets the MongoDB connection string from environment variables
const mongoUri = process.env.MONGODB_URI;

if (!mongoUri) {
  throw new Error("MONGODB_URI is missing");
}

const client = new MongoClient(mongoUri);

// Only updates the database when the --write flag is provided
const applyUpdates = process.argv.includes("--write");

// Fills in missing artwork date fields using data from The Met API
async function backfillArtworkDates() {
  try {
    await client.connect();

    console.log(
      applyUpdates
        ? "Write mode: artwork dates will be updated."
        : "Dry run: no database changes will be made.",
    );

    const database = client.db("artex");
    const collection = database.collection("met_artworks");

    // Finds artworks missing either date_start or date_end
    const filter = {
      $or: [
        { date_start: { $exists: false } },
        { date_end: { $exists: false } },
      ],
    };

    const totalCount = await collection.countDocuments(filter);

    console.log(`Found ${totalCount} artworks with missing date fields.`);

    // Retrieves matching artwork IDs in ascending order
    const artworks = collection
      .find(filter, { projection: { id: 1 } })
      .sort({ id: 1 });

    for await (const artwork of artworks) {
      // Checks that the artwork has a valid numeric ID
      if (!Number.isInteger(artwork.id)) {
        throw new Error(`Artwork ${artwork._id} has an invalid ID`);
      }

      // Waits between API requests to avoid sending them too quickly
      await new Promise((resolve) => setTimeout(resolve, 1500));

      // Fetches the original artwork data from The Met API
      const response = await fetch(
        `https://collectionapi.metmuseum.org/public/collection/v1/objects/${artwork.id}`,
        { signal: AbortSignal.timeout(15000) },
      );

      // Stops if the API request fails
      if (!response.ok) {
        throw new Error(
          `Could not fetch artwork ${artwork.id}: HTTP ${response.status}`,
        );
      }

      const metArtwork = await response.json();

      // Verifies that the API returned the requested artwork
      if (metArtwork.objectID !== artwork.id) {
        throw new Error(`Unexpected object ID for artwork ${artwork.id}`);
      }

      // Converts The Met date fields into the application's date format
      const dates = normalizeArtworkDates(metArtwork);

      // Saves the normalized dates only in write mode
      if (applyUpdates) {
        await collection.updateOne({ _id: artwork._id }, { $set: dates });
      }

      console.log(artwork.id, metArtwork.objectDate, dates);
    }
  } finally {
    await client.close();
  }
}

// Runs the script and reports any errors
backfillArtworkDates().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
