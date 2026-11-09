import type { Db } from "mongodb";
import { ObjectId } from "mongodb";
import { GraphQLError } from "graphql";

type Context = {
  userId: string | null;
};

export function createGalleryResolvers(db: Db) {
  return {
    gallery: async (
      _parent: unknown,
      { id, limit, offset }: { id: string; limit: number; offset: number },
      context: Context,
    ) => {
      if (!context.userId || !ObjectId.isValid(context.userId)) {
        throw new GraphQLError("You must be logged in");
      }

      if (limit < 1 || limit > 100 || offset < 0) {
        throw new GraphQLError("Invalid pagination parameters");
      }

      if (!ObjectId.isValid(id)) {
        return null;
      }

      const gallery = await db.collection("galleries").findOne({
        _id: new ObjectId(id),
        userId: new ObjectId(context.userId),
      });

      if (!gallery) {
        return null;
      }

      const collection = db.collection("met_artworks");
      const filter = {
        id: { $in: gallery.artworkIds ?? [] },
      };

      const [artworks, totalCount] = await Promise.all([
        collection
          .find(filter)
          .sort({ id: 1 })
          .skip(offset)
          .limit(limit)
          .toArray(),
        collection.countDocuments(filter),
      ]);

      return {
        id: gallery._id.toString(),
        title: gallery.title,
        artworks,
        totalCount,
      };
    },
    myGalleries: async (_parent: unknown, _args: unknown, context: Context) => {
      if (!context.userId || !ObjectId.isValid(context.userId)) {
        throw new GraphQLError("You must be logged in");
      }

      const galleries = await db
        .collection("galleries")
        .find({ userId: new ObjectId(context.userId) })
        .toArray();

      return galleries.map((gallery) => ({
        id: gallery._id.toString(),
        userId: gallery.userId.toString(),
        title: gallery.title,
        artworkIds: gallery.artworkIds,
      }));
    },

    createGallery: async (
      _parent: unknown,
      args: { title: string },
      context: Context,
    ) => {
      //checks that the user is logged in
      if (!context.userId || !ObjectId.isValid(context.userId)) {
        throw new GraphQLError("You must be logged in to create a gallery");
      }

      // checks that the gallery have a name
      const title = args.title.trim();

      if (title.length === 0) {
        throw new GraphQLError("Gallery title cannot be empty");
      }

      // saves the gallery in mongo db
      const result = await db.collection("galleries").insertOne({
        userId: new ObjectId(context.userId),
        title,
        artworkIds: [],
        createdAt: new Date(),
      });

      // returns the new gallery
      return {
        id: result.insertedId.toString(),
        userId: context.userId,
        title,
        artworkIds: [],
      };
    },

    renameGallery: async (
      _parent: unknown,
      args: { galleryId: string; title: string },
      context: Context,
    ) => {
      if (!context.userId || !ObjectId.isValid(context.userId)) {
        throw new GraphQLError("You must be logged in");
      }

      if (!ObjectId.isValid(args.galleryId)) {
        throw new GraphQLError("Invalid gallery");
      }

      const title = args.title.trim();

      if (!title) {
        throw new GraphQLError("Gallery title cannot be empty");
      }

      const gallery = await db.collection("galleries").findOneAndUpdate(
        {
          _id: new ObjectId(args.galleryId),
          userId: new ObjectId(context.userId),
        },
        {
          $set: { title },
        },
        {
          returnDocument: "after",
        },
      );

      if (!gallery) {
        throw new GraphQLError("Gallery not found");
      }

      return {
        id: gallery._id.toString(),
        userId: gallery.userId.toString(),
        title: gallery.title,
        artworkIds: gallery.artworkIds,
      };
    },

    deleteGallery: async (
      _parent: unknown,
      args: { galleryId: string },
      context: Context,
    ) => {
      if (!context.userId || !ObjectId.isValid(context.userId)) {
        throw new GraphQLError("You must be logged in");
      }

      if (!ObjectId.isValid(args.galleryId)) {
        throw new GraphQLError("Invalid gallery");
      }

      const result = await db.collection("galleries").deleteOne({
        _id: new ObjectId(args.galleryId),
        userId: new ObjectId(context.userId),
      });

      if (result.deletedCount === 0) {
        throw new GraphQLError("Gallery not found");
      }

      return args.galleryId;
    },

    removeArtworkFromGallery: async (
      _parent: unknown,
      args: { galleryId: string; artworkId: number },
      context: Context,
    ) => {
      if (!context.userId || !ObjectId.isValid(context.userId)) {
        throw new GraphQLError("You must be logged in");
      }

      if (!ObjectId.isValid(args.galleryId)) {
        throw new GraphQLError("Invalid gallery");
      }

      const collection = db.collection<{
        userId: ObjectId;
        title: string;
        artworkIds: number[];
      }>("galleries");

      const gallery = await collection.findOneAndUpdate(
        {
          _id: new ObjectId(args.galleryId),
          userId: new ObjectId(context.userId),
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

      if (!gallery) {
        throw new GraphQLError("Gallery not found");
      }

      return {
        id: gallery._id.toString(),
        userId: gallery.userId.toString(),
        title: gallery.title,
        artworkIds: gallery.artworkIds,
      };
    },

    addArtworkToGallery: async (
      _parent: unknown,
      args: { galleryId: string; artworkId: number },
      context: Context,
    ) => {
      // Check that the user is logged in
      if (!context.userId || !ObjectId.isValid(context.userId)) {
        throw new GraphQLError("You must be logged in");
      }

      // Validate the gallery ID before converting it to ObjectId
      if (!ObjectId.isValid(args.galleryId)) {
        throw new GraphQLError("Invalid gallery");
      }

      const galleryId = new ObjectId(args.galleryId);
      const userId = new ObjectId(context.userId);

      // Make sure the gallery exists and belongs to the logged-in user
      const gallery = await db.collection("galleries").findOne({
        _id: galleryId,
        userId,
      });

      if (!gallery) {
        throw new GraphQLError("Gallery not found");
      }

      // Add the artwork ID without creating duplicates
      await db.collection("galleries").updateOne(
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

      // Fetch the updated gallery so it can be returned to the client
      const updatedGallery = await db.collection("galleries").findOne({
        _id: galleryId,
      });

      if (!updatedGallery) {
        throw new GraphQLError("Gallery not found");
      }

      return {
        id: updatedGallery._id.toString(),
        userId: updatedGallery.userId.toString(),
        title: updatedGallery.title,
        artworkIds: updatedGallery.artworkIds,
      };
    },
  };
}
