import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017";

const client = new MongoClient(uri);

export async function connectToDatabase() {
  await client.connect();

  console.log("Connected to MongoDB");

  // Use the normal Artex database unless another database is explicitly configured.
  return client.db(process.env.MONGODB_DB ?? "artex");
}
