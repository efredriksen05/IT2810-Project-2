import type { Db } from "mongodb";
import { createUserResolvers } from "./userResolvers.js";
import { createArtworkResolvers } from "./artworkResolvers.js";

export function createResolvers(db: Db) {
  return {
    Query: {
      hello: () => "Hello from Artex backend!",
      ...createArtworkResolvers(db),
    },

    Mutation: {
      ...createUserResolvers(db),
    },
  };
}
