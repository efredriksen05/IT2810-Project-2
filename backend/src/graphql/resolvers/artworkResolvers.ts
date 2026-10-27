import type { Db } from "mongodb";

export function createArtworkResolvers(db: Db) {
  return {
    artworks: async (
      _: unknown,
      { limit, offset }: { limit: number; offset: number },
    ) => {
      if (limit < 1 || limit > 100 || offset < 0) {
        throw new Error("Invalid pagination parameters");
      }

      const collection = db.collection("met_artworks");

      const [artworks, totalCount] = await Promise.all([
        collection.find({}).sort({ id: 1 }).skip(offset).limit(limit).toArray(),
        collection.countDocuments({}),
      ]);

      return {
        artworks,
        totalCount,
      };
    },
  };
}
