import { MongoClient } from "mongodb";
import { normalizeArtworkDates } from "./normalizeArtworkDates.js";

const mongoUri = process.env.MONGODB_URI;

if (!mongoUri) {
  throw new Error("MONGODB_URI mangler");
}

const client = new MongoClient(mongoUri);
const applyUpdates = process.argv.includes("--write");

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

    const filter = {
      $or: [
        { date_start: { $exists: false } },
        { date_end: { $exists: false } },
      ],
    };

    const totalCount = await collection.countDocuments(filter);

    console.log(`Found ${totalCount} artworks with missing date fields.`);

    const artworks = collection
      .find(filter, { projection: { id: 1 } })
      .sort({ id: 1 });

    for await (const artwork of artworks) {
      if (!Number.isInteger(artwork.id)) {
        throw new Error(`Artwork ${artwork._id} has an invalid ID`);
      }

      await new Promise((resolve) => setTimeout(resolve, 1500));

      const response = await fetch(
        `https://collectionapi.metmuseum.org/public/collection/v1/objects/${artwork.id}`,
        { signal: AbortSignal.timeout(15000) },
      );

      if (!response.ok) {
        throw new Error(
          `Could not fetch artwork ${artwork.id}: HTTP ${response.status}`,
        );
      }

      const metArtwork = await response.json();

      if (metArtwork.objectID !== artwork.id) {
        throw new Error(`Unexpected object ID for artwork ${artwork.id}`);
      }

      const dates = normalizeArtworkDates(metArtwork);

      if (applyUpdates) {
        await collection.updateOne({ _id: artwork._id }, { $set: dates });
      }

      console.log(artwork.id, metArtwork.objectDate, dates);
    }
  } finally {
    await client.close();
  }
}

backfillArtworkDates().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
