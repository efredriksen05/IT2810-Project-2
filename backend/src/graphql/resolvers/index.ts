import type { Db } from "mongodb";
import { createUserResolvers } from "./userResolvers.js";
import { createArtworkResolvers } from "./artworkResolvers.js";
import { createGalleryResolvers } from "./galleryResolvers.js";

// Combines all GraphQL resolvers into a single resolver object
export function createResolvers(db: Db) {
  // Creates gallery and user resolvers with access to MongoDB
  const galleryResolvers = createGalleryResolvers(db);
  const userResolvers = createUserResolvers(db);

  return {
    // Defines GraphQL queries for fetching data
    Query: {
      ...createArtworkResolvers(db),
      myGalleries: galleryResolvers.myGalleries,
      profileGalleries: galleryResolvers.profileGalleries,
      gallery: galleryResolvers.gallery,
      me: userResolvers.me,
    },

    // Defines GraphQL mutations for modifying data
    Mutation: {
      login: userResolvers.login,
      register: userResolvers.register,
      deleteAccount: userResolvers.deleteAccount,
      updateProfileImage: userResolvers.updateProfileImage,
      createGallery: galleryResolvers.createGallery,
      renameGallery: galleryResolvers.renameGallery,
      deleteGallery: galleryResolvers.deleteGallery,
      addArtworkToGallery: galleryResolvers.addArtworkToGallery,
      removeArtworkFromGallery: galleryResolvers.removeArtworkFromGallery,
      updateCoverImage: userResolvers.updateCoverImage,
    },
  };
}
