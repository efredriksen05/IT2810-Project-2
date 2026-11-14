import type { Db } from "mongodb";
import { createUserResolvers } from "./userResolvers.js";
import { createArtworkResolvers } from "./artworkResolvers.js";
import { createGalleryResolvers } from "./galleryResolvers.js";

export function createResolvers(db: Db) {
  const galleryResolvers = createGalleryResolvers(db);
  const userResolvers = createUserResolvers(db);

  return {
    Query: {
      hello: () => "Hello from Artex backend!",
      ...createArtworkResolvers(db),
      myGalleries: galleryResolvers.myGalleries,
      gallery: galleryResolvers.gallery,
      me: userResolvers.me,
    },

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
