import type { Db } from "mongodb";
import { ObjectId } from "mongodb";
import { GraphQLError } from "graphql";

type Context = {
  userId: string | null;
};

export function createGalleryResolvers(db: Db) {
  return {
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
  };
}
