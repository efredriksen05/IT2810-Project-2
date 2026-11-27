import type { Db } from "mongodb";
import { ObjectId } from "mongodb";
import { GraphQLError } from "graphql";

import type { Context } from "../context.js";
import { requireUserId, parseObjectId } from "../../validation/identity.js";
import { validatePagination } from "../../validation/pagination.js";
import { toGallery } from "../../features/galleries/mapping.js";
import {
  addArtworkToGallery,
  createGallery,
  deleteGallery,
  getGalleryPage,
  getProfileGalleries,
  getUserGalleries,
  removeArtworkFromGallery,
  renameGallery,
} from "../../features/galleries/queries.js";

// Removes extra spaces from a gallery title and rejects empty titles
function requireTitle(title: string) {
  const trimmed = title.trim();
  if (!trimmed) throw new GraphQLError("Gallery title cannot be empty");
  return trimmed;
}

// Creates GraphQL resolvers for managing user galleries. The resolvers check
// who is logged in and validate the input; the database work is done in
// features/galleries.
export function createGalleryResolvers(db: Db) {
  return {
    // Returns a gallery and its paginated artworks, or null if the user has
    // no gallery with this ID
    gallery: async (
      _parent: unknown,
      { id, limit, offset }: { id: string; limit: number; offset: number },
      context: Context,
    ) => {
      const userId = requireUserId(context);
      validatePagination(limit, offset);

      if (!ObjectId.isValid(id)) return null;
      return getGalleryPage(db, userId, new ObjectId(id), limit, offset);
    },

    // Returns all galleries belonging to the authenticated user
    myGalleries: async (_parent: unknown, _args: unknown, context: Context) => {
      const userId = requireUserId(context);
      const galleries = await getUserGalleries(db, userId);
      return galleries.map(toGallery);
    },

    profileGalleries: (
      _parent: unknown,
      { limit, offset }: { limit: number; offset: number },
      context: Context,
    ) => {
      const userId = requireUserId(context);
      validatePagination(limit, offset);
      return getProfileGalleries(db, userId, limit, offset);
    },

    // Creates a new gallery for the authenticated user
    createGallery: async (
      _parent: unknown,
      args: { title: string },
      context: Context,
    ) => {
      const userId = requireUserId(context, {
        missingMessage: "You must be logged in to create a gallery",
      });
      const gallery = await createGallery(db, userId, requireTitle(args.title));
      return toGallery(gallery);
    },

    // Renames a gallery belonging to the authenticated user
    renameGallery: async (
      _parent: unknown,
      args: { galleryId: string; title: string },
      context: Context,
    ) => {
      const userId = requireUserId(context);
      const galleryId = parseObjectId(args.galleryId, "Invalid gallery");

      const gallery = await renameGallery(
        db,
        userId,
        galleryId,
        requireTitle(args.title),
      );
      if (!gallery) throw new GraphQLError("Gallery not found");
      return toGallery(gallery);
    },

    // Deletes a gallery belonging to the authenticated user
    deleteGallery: async (
      _parent: unknown,
      args: { galleryId: string },
      context: Context,
    ) => {
      const userId = requireUserId(context);
      const galleryId = parseObjectId(args.galleryId, "Invalid gallery");

      if (!(await deleteGallery(db, userId, galleryId))) {
        throw new GraphQLError("Gallery not found");
      }
      return args.galleryId;
    },

    // Removes an artwork from a gallery belonging to the user
    removeArtworkFromGallery: async (
      _parent: unknown,
      args: { galleryId: string; artworkId: number },
      context: Context,
    ) => {
      const userId = requireUserId(context);
      const galleryId = parseObjectId(args.galleryId, "Invalid gallery");

      const gallery = await removeArtworkFromGallery(
        db,
        userId,
        galleryId,
        args.artworkId,
      );
      if (!gallery) throw new GraphQLError("Gallery not found");
      return toGallery(gallery);
    },

    // Adds an artwork to a gallery without creating duplicates
    addArtworkToGallery: async (
      _parent: unknown,
      args: { galleryId: string; artworkId: number },
      context: Context,
    ) => {
      const userId = requireUserId(context);
      const galleryId = parseObjectId(args.galleryId, "Invalid gallery");

      const gallery = await addArtworkToGallery(
        db,
        userId,
        galleryId,
        args.artworkId,
      );
      if (!gallery) throw new GraphQLError("Gallery not found");
      return toGallery(gallery);
    },
  };
}
