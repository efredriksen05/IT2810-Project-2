import { ApolloServer } from "@apollo/server";
import { startStandaloneServer } from "@apollo/server/standalone";
import { connectToDatabase } from "./db.js";
import {
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import { GraphQLError } from "graphql/error/index.js";

// Hash a password using scrypt
const scrypt = promisify(scryptCallback);

async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = (await scrypt(password, salt, 64)) as Buffer;
  return `${salt.toString("hex")}:${hash.toString("hex")}`;
}

async function verifyPassword(
  password: string,
  storedHash: string,
): Promise<boolean> {
  const [saltHex, hashHex] = storedHash.split(":");
  if (!saltHex || !hashHex) return false;

  const salt = Buffer.from(saltHex, "hex");
  const expectedHash = Buffer.from(hashHex, "hex");
  const actualHash = (await scrypt(
    password,
    salt,
    expectedHash.length,
  )) as Buffer;

  return (
    expectedHash.length === actualHash.length &&
    timingSafeEqual(expectedHash, actualHash)
  );
}

// Connect to MongoDB
const db = await connectToDatabase();

// Prevent duplicate usernames at the database level
await db.collection("users").createIndex({ username: 1 }, { unique: true });

// Define the GraphQL schema
const typeDefs = `#graphql
  type Artwork {
    id: Int!
    title: String!
    artist_display: String
    date_display: String
    date_start: Int
    date_end: Int
    image_url: String
  }

  type ArtworkPage {
    artworks: [Artwork!]!
    totalCount: Int!
  }

  type User {
    id: ID!
    username: String!
  }

  enum ArtworkSort {
    TITLE_ASC
    TITLE_DESC
    ARTIST_ASC
    ARTIST_DESC
    YEAR_ASC
    YEAR_DESC
  }

  type Query {
    hello: String!
    artworks(limit: Int!, offset: Int!, search: String, artist: String, sort: ArtworkSort): ArtworkPage!
    artists(limit: Int!, offset: Int!, search: String): [String!]!
  }

  type Mutation {
    register(username: String!, password: String!): User!
    login(username: String!, password: String!): User!
  }
`;

// Define how queries are resolved
const resolvers = {
  Query: {
    hello: () => "Hello from Artex backend!",

    artists: async (
      _: unknown,
      {
        limit,
        offset,
        search,
      }: {
        limit: number;
        offset: number;
        search?: string | null;
      },
    ) => {
      if (limit < 1 || limit > 100 || offset < 0) {
        throw new Error("Invalid pagination parameters");
      }

      const collection = db.collection("met_artworks");
      const searchTerm = search?.trim() ?? "";
      const escapedSearchTerm = searchTerm.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&",
      );

      const artists = await collection
        .aggregate<{ name: string }>([
          {
            $match: {
              artist_display: { $type: "string" },
            },
          },
          {
            $match: {
              artist_display: {
                $regex: escapedSearchTerm,
                $options: "i",
              },
            },
          },
          {
            $group: {
              _id: "$artist_display",
            },
          },
          {
            $match: {
              _id: { $regex: "\\S" },
            },
          },
          { $sort: { _id: 1 } },
          { $skip: offset },
          { $limit: limit },
          {
            $project: {
              _id: 0,
              name: "$_id",
            },
          },
        ])
        .toArray();

      return artists.map((artist) => artist.name);
    },
    artworks: async (
      _: unknown,
      {
        limit,
        offset,
        search,
        artist,
        sort,
      }: {
        limit: number;
        offset: number;
        search?: string | null;
        artist?: string | null;
        sort?:
          | "TITLE_ASC"
          | "TITLE_DESC"
          | "ARTIST_ASC"
          | "ARTIST_DESC"
          | "YEAR_ASC"
          | "YEAR_DESC"
          | null;
      },
    ) => {
      if (limit < 1 || limit > 100 || offset < 0) {
        throw new Error("Invalid pagination parameters");
      }
      const collection = db.collection("met_artworks");
      const searchTerm = search?.trim() ?? "";
      const escapedSearchTerm = searchTerm.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&",
      );

      const searchFilter = searchTerm
        ? {
            $or: [
              { title: { $regex: escapedSearchTerm, $options: "i" } },
              { artist_display: { $regex: escapedSearchTerm, $options: "i" } },
            ],
          }
        : {};

      const filter = {
        ...searchFilter,
        ...(artist ? { artist_display: artist } : {}),
      };

      let sortOrder: Record<string, 1 | -1>;

      switch (sort) {
        case "TITLE_ASC":
          sortOrder = { titleSort: 1, id: 1 };
          break;
        case "TITLE_DESC":
          sortOrder = { titleSort: -1, id: 1 };
          break;
        case "ARTIST_ASC":
          sortOrder = { artistUnknown: 1, artist_display: 1, id: 1 };
          break;
        case "ARTIST_DESC":
          sortOrder = { artistUnknown: 1, artist_display: -1, id: 1 };
          break;
        case "YEAR_ASC":
          sortOrder = { dateUnknown: 1, date_start: 1, id: 1 };
          break;
        case "YEAR_DESC":
          sortOrder = { dateUnknown: 1, date_start: -1, id: 1 };
          break;
        default:
          sortOrder = { id: 1 };
      }

      const [artworks, totalCount] = await Promise.all([
        collection
          .aggregate(
            [
              { $match: filter },
              {
                $set: {
                  artistUnknown: {
                    $cond: [
                      {
                        $in: [
                          {
                            $toLower: {
                              $trim: {
                                input: { $ifNull: ["$artist_display", ""] },
                              },
                            },
                          },
                          ["", "unknown"],
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                  dateUnknown: {
                    $cond: [{ $isNumber: "$date_start" }, 0, 1],
                  },
                  titleSort: {
                    $reduce: {
                      input: ['"', "“", "”"],
                      initialValue: "$title",
                      in: {
                        $replaceAll: {
                          input: "$$value",
                          find: "$$this",
                          replacement: "",
                        },
                      },
                    },
                  },
                },
              },
              { $sort: sortOrder },
              { $skip: offset },
              { $limit: limit },
              { $unset: ["titleSort", "artistUnknown", "dateUnknown"] },
            ],
            {
              collation: { locale: "en", strength: 1 },
            },
          )
          .toArray(),
        collection.countDocuments(filter, {
          collation: { locale: "en", strength: 1 },
        }),
      ]);

      return {
        artworks,
        totalCount,
      };
    },
  },
  Mutation: {
    login: async (
      _parent: unknown,
      args: { username: string; password: string },
    ) => {
      const username = args.username.trim().toLowerCase();
      const user = await db.collection("users").findOne({ username });

      if (!user || typeof user.passwordHash !== "string") {
        throw new GraphQLError("Incorrect username or password");
      }

      const passwordIsCorrect = await verifyPassword(
        args.password,
        user.passwordHash,
      );
      if (!passwordIsCorrect) {
        throw new GraphQLError("Incorrect username or password");
      }

      return { id: user._id.toString(), username: user.username };
    },
    register: async (
      _parent: unknown,
      args: { username: string; password: string },
    ) => {
      const username = args.username.trim().toLowerCase();

      if (username.length < 3 || username.length > 20) {
        throw new GraphQLError("Username must be between 3 and 20 characters");
      }
      if (args.password.length < 8 || args.password.length > 100) {
        throw new GraphQLError("Password must be between 8 and 100 characters");
      }

      const users = db.collection("users");

      const existing = await users.findOne({ username });
      if (existing) {
        throw new GraphQLError("Username is already taken");
      }

      const passwordHash = await hashPassword(args.password);

      try {
        const result = await users.insertOne({
          username,
          passwordHash,
          createdAt: new Date(),
        });
        return { id: result.insertedId.toString(), username };
      } catch (err: unknown) {
        if (
          typeof err === "object" &&
          err !== null &&
          "code" in err &&
          err.code === 11000
        ) {
          throw new GraphQLError("Username is already taken");
        }

        throw err;
      }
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
