import { MongoClient } from "mongodb";

const API_URL =
  "https://api.artic.edu/api/v1/artworks?limit=50&fields=id,title,artist_display,date_display,image_id,is_public_domain";

const MONGODB_URI = process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017";

type Artwork = {
  id: number;
  title: string;
  artist_display: string | null;
  date_display: string | null;
  image_id: string | null;
  is_public_domain: boolean;
};

async function importArtworks() {
  const response = await fetch(API_URL);

  if (!response.ok) {
    throw new Error(`API request failed: ${response.status}`);
  }

  const result = (await response.json()) as { data: Artwork[] };

  const client = new MongoClient(MONGODB_URI);

  try {
    await client.connect();

    const collection = client.db("artex").collection<Artwork>("artworks");

    for (const artwork of result.data) {
      await collection.updateOne(
        { id: artwork.id },
        { $set: artwork },
        { upsert: true },
      );
    }

    console.log(`Imported ${result.data.length} artworks into MongoDB`);
  } finally {
    await client.close();
  }
}

importArtworks().catch((error) => {
  console.error("Failed to import artworks:", error);
  process.exitCode = 1;
});
