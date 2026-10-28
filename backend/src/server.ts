import "dotenv/config";
import { ApolloServer } from "@apollo/server";
import { startStandaloneServer } from "@apollo/server/standalone";
import { connectToDatabase } from "./db.js";
import { typeDefs } from "./graphql/typeDefs.js";
import { createResolvers } from "./graphql/resolvers/index.js";
import { verifyToken } from "./utils/token.js";

// Connect to MongoDB
const db = await connectToDatabase();

// Prevent duplicate usernames at the database level
await db.collection("users").createIndex({ username: 1 }, { unique: true });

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
    const authorization = req.headers.authorization;

    if (!authorization?.startsWith("Bearer ")) {
      return { userId: null };
    }

    const token = authorization.slice(7);

    try {
      const userId = verifyToken(token);
      return { userId };
    } catch {
      return { userId: null };
    }
  },
});

console.log(`Server running at ${url}`);
