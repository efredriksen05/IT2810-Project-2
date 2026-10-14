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
    image_id: String
    is_public_domain: Boolean
  }

  type Query {
    hello: String!
    artworks: [Artwork!]!
  }
`;

// Define how queries are resolved
const resolvers = {
  Query: {
    hello: () => "Hello from Artex backend!",

    artworks: async () => {
      return await db.collection("artworks").find({}).toArray();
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
