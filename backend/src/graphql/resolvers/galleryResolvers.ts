import type { Db } from "mongodb";
import { ObjectId } from "mongodb";
import { GraphQLError } from "graphql";

import type { Context } from "../context.js";
import type { GalleryDocument } from "../../types/documents.js";
import { requireUserId, parseObjectId } from "../../validation/identity.js";
import { validatePagination } from "../../validation/pagination.js";
import { toGallery } from "../../features/galleries/mapping.js";

// Creates GraphQL resolvers for managing user galleries
export function createGalleryResolvers(db: Db) {
  return {
    // Returns a gallery and its paginated artworks
    gallery: async (
      _parent: unknown,
      { id, limit, offset }: { id: string; limit: number; offset: number },
      context: Context,
    ) => {
      // Gets the authenticated user's ID
      const authenticatedUserId = requireUserId(context);

      // Validates the pagination values
      validatePagination(limit, offset, (message) => new GraphQLError(message));

      // Returns null if the gallery ID is invalid
      if (!ObjectId.isValid(id)) {
        return null;
      }

      // Finds the gallery only if it belongs to the authenticated user
      const gallery = await db
        .collection<GalleryDocument>("galleries")
        .findOne({
          _id: new ObjectId(id),
          userId: authenticatedUserId,
        });

      // Returns null if the gallery does not exist or is not accessible
      if (!gallery) {
        return null;
      }

      // Filters artworks by the IDs saved in the gallery
      const collection = db.collection("met_artworks");
      const filter = {
        id: { $in: gallery.artworkIds ?? [] },
      };

      // Fetches paginated artworks and their total count in parallel
      const [artworks, totalCount] = await Promise.all([
        collection
          .find(filter)
          .sort({ id: 1 })
          .skip(offset)
          .limit(limit)
          .toArray(),
        collection.countDocuments(filter),
      ]);

      // Returns the gallery with its artworks and total count
      return {
        id: gallery._id.toString(),
        title: gallery.title,
        artworks,
        totalCount,
      };
    },

    // Returns all galleries belonging to the authenticated user
    myGalleries: async (_parent: unknown, _args: unknown, context: Context) => {
      const authenticatedUserId = requireUserId(context);

      const galleries = await db
        .collection<GalleryDocument>("galleries")
        .find({ userId: authenticatedUserId })
        .toArray();

      return galleries.map(toGallery);
    },

    // Creates a new gallery for the authenticated user
    createGallery: async (
      _parent: unknown,
      args: { title: string },
      context: Context,
    ) => {
      // Checks that the user is logged in
      const authenticatedUserId = requireUserId(context, {
        missingMessage: "You must be logged in to create a gallery",
      });

      // Removes extra spaces and checks that the title is not empty
      const title = args.title.trim();

      if (title.length === 0) {
        throw new GraphQLError("Gallery title cannot be empty");
      }

      // Prepares the new gallery document
      const newGallery: GalleryDocument = {
        userId: authenticatedUserId,
        title,
        artworkIds: [],
        createdAt: new Date(),
      };

      // Saves the new gallery in MongoDB
      const result = await db
        .collection<GalleryDocument>("galleries")
        .insertOne(newGallery);

      // Returns the newly created gallery using the shared mapping function
      return toGallery({
        ...newGallery,
        _id: result.insertedId,
      });
    },

    // Renames a gallery belonging to the authenticated user
    renameGallery: async (
      _parent: unknown,
      args: { galleryId: string; title: string },
      context: Context,
    ) => {
      // Gets the user ID and validates the gallery ID
      const authenticatedUserId = requireUserId(context);
      const validatedGalleryId = parseObjectId(
        args.galleryId,
        "Invalid gallery",
      );

      // Removes extra spaces and validates the new title
      const title = args.title.trim();

      if (!title) {
        throw new GraphQLError("Gallery title cannot be empty");
      }

      // Updates the gallery title and returns the updated document
      const gallery = await db
        .collection<GalleryDocument>("galleries")
        .findOneAndUpdate(
          {
            _id: validatedGalleryId,
            userId: authenticatedUserId,
          },
          {
            $set: { title },
          },
          {
            returnDocument: "after",
          },
        );

      // Throws an error if the gallery was not found
      if (!gallery) {
        throw new GraphQLError("Gallery not found");
      }

      return toGallery(gallery);
    },

    // Deletes a gallery belonging to the authenticated user
    deleteGallery: async (
      _parent: unknown,
      args: { galleryId: string },
      context: Context,
    ) => {
      // Gets the user ID and validates the gallery ID
      const authenticatedUserId = requireUserId(context);
      const validatedGalleryId = parseObjectId(
        args.galleryId,
        "Invalid gallery",
      );

      // Deletes the gallery only if it belongs to the user
      const result = await db
        .collection<GalleryDocument>("galleries")
        .deleteOne({
          _id: validatedGalleryId,
          userId: authenticatedUserId,
        });

      // Throws an error if no gallery was deleted
      if (result.deletedCount === 0) {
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
      // Gets the user ID and validates the gallery ID
      const authenticatedUserId = requireUserId(context);
      const validatedGalleryId = parseObjectId(
        args.galleryId,
        "Invalid gallery",
      );

      const collection = db.collection<GalleryDocument>("galleries");

      // Removes the artwork ID and returns the updated gallery
      const gallery = await collection.findOneAndUpdate(
        {
          _id: validatedGalleryId,
          userId: authenticatedUserId,
        },
        {
          $pull: {
            artworkIds: args.artworkId,
          },
        },
        {
          returnDocument: "after",
        },
      );

      // Throws an error if the gallery was not found
      if (!gallery) {
        throw new GraphQLError("Gallery not found");
      }

      return toGallery(gallery);
    },

    // Adds an artwork to a gallery without creating duplicates
    addArtworkToGallery: async (
      _parent: unknown,
      args: { galleryId: string; artworkId: number },
      context: Context,
    ) => {
      // Gets the user ID and validates the gallery ID
      const authenticatedUserId = requireUserId(context);
      const validatedGalleryId = parseObjectId(
        args.galleryId,
        "Invalid gallery",
      );

      const galleryId = validatedGalleryId;
      const userId = authenticatedUserId;

      // Checks that the gallery exists and belongs to the user
      const gallery = await db
        .collection<GalleryDocument>("galleries")
        .findOne({
          _id: galleryId,
          userId,
        });

      if (!gallery) {
        throw new GraphQLError("Gallery not found");
      }

      // Adds the artwork ID only if it is not already in the gallery
      await db.collection<GalleryDocument>("galleries").updateOne(
        {
          _id: galleryId,
          userId,
        },
        {
          $addToSet: {
            artworkIds: args.artworkId,
          },
        },
      );

      // Fetches the updated gallery to return to the client
      const updatedGallery = await db
        .collection<GalleryDocument>("galleries")
        .findOne({
          _id: galleryId,
        });

      if (!updatedGallery) {
        throw new GraphQLError("Gallery not found");
      }

      return toGallery(updatedGallery);
    },
  };
}
