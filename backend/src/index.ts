import { ApolloServer } from "@apollo/server";
import { startStandaloneServer } from "@apollo/server/standalone";
import { connectToDatabase } from "./db.js";

// Connect to MongoDB
const db = await connectToDatabase();

// Define the GraphQL schema
const typeDefs = `#graphql
  type Artwork {
    id: Int!
    title: String!
    artist_display: String
    date_display: String
    image_url: String
  }

  type ArtworkPage {
    artworks: [Artwork!]!
    totalCount: Int!
  }

  type Query {
    hello: String!
    artworks(limit: Int!, offset: Int!): ArtworkPage!
  }
`;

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
