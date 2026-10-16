import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017";

const client = new MongoClient(uri);

export async function connectToDatabase() {
  await client.connect();

  console.log("Connected to MongoDB");

  return client.db("artex");
}
