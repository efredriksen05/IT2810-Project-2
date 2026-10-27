import { ApolloServer } from "@apollo/server";
import { startStandaloneServer } from "@apollo/server/standalone";
import { connectToDatabase } from "./db.js";
import { typeDefs } from "./graphql/typeDefs.js";
import { createUserResolvers } from "./graphql/resolvers/userResolvers.js";
import { createArtworkResolvers } from "./graphql/resolvers/artworkResolvers.js";

// Connect to MongoDB
const db = await connectToDatabase();

// Prevent duplicate usernames at the database level
await db.collection("users").createIndex({ username: 1 }, { unique: true });

const resolvers = {
  Query: {
    hello: () => "Hello from Artex backend!",
    ...createArtworkResolvers(db),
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
