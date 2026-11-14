import "dotenv/config";
import { ApolloServer } from "@apollo/server";
import { startStandaloneServer } from "@apollo/server/standalone";
import { connectToDatabase } from "./db.js";
import { typeDefs } from "./graphql/typeDefs.js";
import { createResolvers } from "./graphql/resolvers/index.js";
import { authenticateUser } from "./utils/auth.js";
import { createIndexes } from "./createIndexes.js";

// Connect to MongoDB
const db = await connectToDatabase();
await createIndexes(db);

const resolvers = createResolvers(db);

type Context = {
  userId: string | null;
};

// Create the Apollo Server
const server = new ApolloServer<Context>({
  typeDefs,
  resolvers,
});

// Start the server
const { url } = await startStandaloneServer(server, {
  listen: { port: 3001, host: "127.0.0.1" },

  context: async ({ req }): Promise<Context> => {
    return { userId: await authenticateUser(db, req.headers.authorization) };
  },
});

console.log(`Server running at ${url}`);
