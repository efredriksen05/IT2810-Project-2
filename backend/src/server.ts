import "dotenv/config";
import { ApolloServer } from "@apollo/server";
import { startStandaloneServer } from "@apollo/server/standalone";
import { connectToDatabase } from "./db.js";
import { typeDefs } from "./graphql/typeDefs.js";
import { createResolvers } from "./graphql/resolvers/index.js";
import { createContext, type Context } from "./graphql/context.js";
import { createIndexes } from "./createIndexes.js";
import { ensureTestUser } from "./features/users/testUser.js";

// Connects to MongoDB and ensures the required indexes exist
const db = await connectToDatabase();
await createIndexes(db);

await ensureTestUser(db);

// Creates the GraphQL resolvers with access to the database
const resolvers = createResolvers(db);

// Configures the Apollo GraphQL server
const server = new ApolloServer<Context>({
  typeDefs,
  resolvers,
});

// Starts the server and creates the authentication context for each request
const { url } = await startStandaloneServer(server, {
  listen: { port: 3001, host: "127.0.0.1" },

  context: async ({ req }): Promise<Context> =>
    createContext(db, req.headers.authorization),
});

console.log(`Server running at ${url}`);
