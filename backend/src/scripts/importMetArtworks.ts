import { MongoClient } from "mongodb";
import { normalizeArtworkDates } from "../features/artworks/normalizeDates.js";
import { buildNormalizedFields } from "../features/artworks/normalizedFields.js";

// Configures the import limits and progress tracking
const mongoUri = process.env.MONGODB_URI;
const IMPORT_LIMIT = 1000;

// Used only until the first checkpoint has been saved in MongoDB
const INITIAL_OFFSET = 0;
const PAGE_SIZE = 100;
const IMPORT_PROGRESS_ID = "met-artworks";

// Pauses execution between API requests
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

if (!mongoUri) {
  throw new Error("MONGODB_URI is missing");
}

const client = new MongoClient(mongoUri);

// Defines the artwork data returned by The Met API
type MetArtwork = {
  objectID: number;
  title: string;
  objectName: string;
  artistDisplayName: string;
  objectDate: string;
  objectBeginDate: number;
  objectEndDate: number;
  primaryImageSmall: string;
  isPublicDomain: boolean;
  medium: string;
  dimensions: string;
  country: string;
  city: string;
  culture: string;
  period: string;
};

// Imports public-domain paintings from The Met into MongoDB
async function importArtworks() {
  try {
    await client.connect();

    const database = client.db("artex");
    const collection = database.collection("met_artworks");

    // Loads the saved import progress
    const progressCollection = database.collection<{
      _id: string;
      offset: number;
      updatedAt: Date;
    }>("import_progress");
    const progress = await progressCollection.findOne({
      _id: IMPORT_PROGRESS_ID,
    });

    // Resumes from the saved offset or uses the initial offset
    let imported = 0;
    let offset = progress?.offset ?? INITIAL_OFFSET;

    console.log(`Resuming import from offset ${offset}`);

    // Saves the current import position in MongoDB
    async function saveProgress() {
      await progressCollection.updateOne(
        { _id: IMPORT_PROGRESS_ID },
        { $set: { offset, updatedAt: new Date() } },
        { upsert: true },
      );
    }
    // Continues until the import limit is reached
    while (imported < IMPORT_LIMIT) {
      // Fetches a page of artwork IDs from The Met API
      const searchResponse = await fetch(
        `https://collectionapi.metmuseum.org/public/collection/v1.1/search?hasImages=true&q=painting&offset=${offset}&limit=${PAGE_SIZE}`,
      );

      if (!searchResponse.ok) {
        throw new Error(`Search failed: ${searchResponse.status}`);
      }

      const searchData = (await searchResponse.json()) as {
        objectIDs: number[] | null;
      };

      const objectIDs = searchData.objectIDs ?? [];

      // Stops when no more artwork IDs are returned
      if (objectIDs.length === 0) {
        console.log("No more artworks found.");
        break;
      }

      console.log(`Checking ${objectIDs.length} IDs from offset ${offset}`);

      // Processes each artwork individually
      for (const id of objectIDs) {
        if (imported >= IMPORT_LIMIT) break;

        // Waits between requests to avoid overloading the API
        await sleep(500);

        // Fetches the full artwork details
        const response = await fetch(
          `https://collectionapi.metmuseum.org/public/collection/v1/objects/${id}`,
        );

        // Skips artworks that no longer exist
        if (response.status === 404) {
          offset++;
          await saveProgress();
          continue;
        }
        if (!response.ok) {
          throw new Error(`Fetching artwork ${id} failed: ${response.status}`);
        }

        const artwork = (await response.json()) as MetArtwork;

        // Keeps only public-domain paintings with an available image
        if (
          !/^paintings?$/i.test(artwork.objectName?.trim() ?? "") ||
          !artwork.isPublicDomain ||
          !artwork.primaryImageSmall?.trim()
        ) {
          offset++;
          await saveProgress();
          continue;
        }

        const fields = {
          id: artwork.objectID,
          title: artwork.title,
          artist_display: artwork.artistDisplayName,
          date_display: artwork.objectDate,
          ...normalizeArtworkDates(artwork),
          image_url: artwork.primaryImageSmall,
          medium: artwork.medium,
          dimensions: artwork.dimensions,
          country: artwork.country,
          city: artwork.city,
          culture: artwork.culture,
          period: artwork.period,
        };

        // Inserts or updates the artwork in MongoDB, with the derived fields
        // the search, filters and sorting use
        await collection.updateOne(
          { id: artwork.objectID },
          {
            $set: { ...fields, normalized: buildNormalizedFields(fields) },
          },
          { upsert: true },
        );

        // Saves progress after processing each artwork
        offset++;
        await saveProgress();
        imported++;
        console.log(`Imported ${imported}/${IMPORT_LIMIT}: ${artwork.title}`);
      }

      // Waits before requesting the next page
      await sleep(2000);
    }

    console.log(`Completed! Imported ${imported} artworks.`);
  } finally {
    await client.close();
  }
}

// Runs the import and reports any errors
importArtworks().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
