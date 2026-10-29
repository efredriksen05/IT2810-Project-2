import { MongoClient } from "mongodb";
import { normalizeArtworkDates } from "./normalizeArtworkDates.js";

const mongoUri = process.env.MONGODB_URI;
const IMPORT_LIMIT = 1000;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

if (!mongoUri) {
  throw new Error("MONGODB_URI mangler");
}

const client = new MongoClient(mongoUri);

type MetArtwork = {
  objectID: number;
  title: string;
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

async function importArtworks() {
  try {
    await client.connect();

    const database = client.db("artex");
    const collection = database.collection("met_artworks");

    let imported = 0;
    let offset = 0;
    const PAGE_SIZE = 100;

    while (imported < IMPORT_LIMIT) {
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

      if (objectIDs.length === 0) {
        console.log("No more artworks found.");
        break;
      }

      console.log(`Checking ${objectIDs.length} IDs from offset ${offset}`);

      for (const id of objectIDs) {
        if (imported >= IMPORT_LIMIT) break;

        await sleep(500);

        const response = await fetch(
          `https://collectionapi.metmuseum.org/public/collection/v1/objects/${id}`,
        );

        if (!response.ok) continue;

        const artwork = (await response.json()) as MetArtwork;

        if (!artwork.isPublicDomain || !artwork.primaryImageSmall) {
          continue;
        }

        await collection.updateOne(
          { id: artwork.objectID },
          {
            $set: {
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
            },
          },
          { upsert: true },
        );

        imported++;
        console.log(`Imported ${imported}/${IMPORT_LIMIT}: ${artwork.title}`);
      }

      offset += PAGE_SIZE;
      await sleep(2000);
    }

    console.log(`Completed! Imported ${imported} artworks.`);
  } finally {
    await client.close();
  }
}

importArtworks().catch(console.error);
