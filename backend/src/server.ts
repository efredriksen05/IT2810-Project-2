import "dotenv/config";
import { ApolloServer } from "@apollo/server";
import { startStandaloneServer } from "@apollo/server/standalone";
import { connectToDatabase } from "./db.js";
import { typeDefs } from "./graphql/typeDefs.js";
import { createResolvers } from "./graphql/resolvers/index.js";
import { createContext, type Context } from "./graphql/context.js";
import { createIndexes } from "./createIndexes.js";
import { syncNormalizedFields } from "./features/artworks/normalizedFields.js";
import { ensureTestUser } from "./features/users/testUser.js";

// Connects to MongoDB and ensures the required indexes exist
const db = await connectToDatabase();
await createIndexes(db);

// Adds the derived search, filter and sort fields to artworks that are
// missing them, for example after an import or a new field version
const { updated } = await syncNormalizedFields(db);
if (updated > 0) console.log(`Updated derived fields on ${updated} artworks`);

await ensureTestUser(db);

// Creates the GraphQL resolvers with access to the database
const resolvers = createResolvers(db);

// Configures the Apollo GraphQL server
const server = new ApolloServer<Context>({
  typeDefs,
  resolvers,
  // Error responses never include stack traces, so they do not reveal file
  // paths or code to clients, whatever NODE_ENV is set to on the server
  includeStacktraceInErrorResponses: false,
});

// Starts the server and creates the authentication context for each request
const { url } = await startStandaloneServer(server, {
  listen: { port: 3001, host: "127.0.0.1" },

  context: async ({ req }): Promise<Context> =>
    createContext(db, req.headers.authorization),
});

console.log(`Server running at ${url}`);
