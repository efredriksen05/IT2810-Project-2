import type { Db } from "mongodb";
import { createUserResolvers } from "./userResolvers.js";
import { createArtworkResolvers } from "./artworkResolvers.js";
import { createGalleryResolvers } from "./galleryResolvers.js";

export function createResolvers(db: Db) {
  const galleryResolvers = createGalleryResolvers(db);

  return {
    Query: {
      hello: () => "Hello from Artex backend!",
      ...createArtworkResolvers(db),
      myGalleries: galleryResolvers.myGalleries,
    },

    Mutation: {
      ...createUserResolvers(db),
      createGallery: galleryResolvers.createGallery,
    },
  };
}
