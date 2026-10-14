import { ApolloServer } from "@apollo/server";
import { startStandaloneServer } from "@apollo/server/standalone";
import { connectToDatabase } from "./db.js";

// Define the GraphQL schema
const typeDefs = `#graphql
  type Query {
    hello: String!
  }
`;

// Define how queries are resolved
const resolvers = {
  Query: {
    hello: () => "Hello from Artex backend!",
  },
};

// Connect to MongoDB before starting the server
await connectToDatabase();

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
