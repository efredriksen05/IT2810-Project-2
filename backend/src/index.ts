import { ApolloServer } from "@apollo/server";
import { startStandaloneServer } from "@apollo/server/standalone";
import { connectToDatabase } from "./db.js";
import { typeDefs } from "./graphql/typeDefs.js";
import { createUserResolvers } from "./graphql/resolvers/userResolvers.js";

// Connect to MongoDB
const db = await connectToDatabase();

// Prevent duplicate usernames at the database level
await db.collection("users").createIndex({ username: 1 }, { unique: true });

// Define how queries are resolved
const resolvers = {
  Query: {
    hello: () => "Hello from Artex backend!",

    artworks: async (
      _: unknown,
      { limit, offset }: { limit: number; offset: number },
    ) => {
      if (limit < 1 || limit > 100 || offset < 0) {
        throw new Error("Invalid pagination parameters");
      }
      const collection = db.collection("met_artworks");

      const [artworks, totalCount] = await Promise.all([
        collection.find({}).sort({ id: 1 }).skip(offset).limit(limit).toArray(),
        collection.countDocuments({}),
      ]);

      return {
        artworks,
        totalCount,
      };
    },
  },

  Mutation: {
    ...createUserResolvers(db),
  },
};

// Create the Apollo Server
const server = new ApolloServer({
  typeDefs,
  resolvers,
});

// Start the server
const { url } = await startStandaloneServer(server, {
  listen: { port: 3001, host: "127.0.0.1" },
});

console.log(`Server running at ${url}`);
