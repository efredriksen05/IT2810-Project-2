import { MongoClient } from "mongodb";

const mongoUri = process.env.MONGODB_URI;

if (!mongoUri) {
  throw new Error("MONGODB_URI mangler");
}

const client = new MongoClient(mongoUri);

type MetArtwork = {
  objectID: number;
  title: string;
  artistDisplayName: string;
  objectDate: string;
  primaryImageSmall: string;
  isPublicDomain: boolean;
};

async function importArtworks() {
  try {
    await client.connect();

    const database = client.db("artex");
    const collection = database.collection("met_artworks");

    const searchResponse = await fetch(
      "https://collectionapi.metmuseum.org/public/collection/v1.1/search?hasImages=true&q=painting&limit=100",
    );

    if (!searchResponse.ok) {
      throw new Error(`Search failed: ${searchResponse.status}`);
    }

    const searchData = (await searchResponse.json()) as {
      objectIDs: number[] | null;
    };

    if (!searchData.objectIDs) {
      throw new Error("Ingen kunstverk funnet");
    }

    let imported = 0;

    for (const id of searchData.objectIDs) {
      if (imported >= 20) break;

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
            image_url: artwork.primaryImageSmall,
          },
        },
        { upsert: true },
      );

      imported++;
      console.log(`Imported ${imported}/20: ${artwork.title}`);
    }

    console.log(`Completed! Imported ${imported} artworks.`);
  } finally {
    await client.close();
  }
}

importArtworks().catch(console.error);
