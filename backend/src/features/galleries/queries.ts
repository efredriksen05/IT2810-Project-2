import type { Db, ObjectId } from "mongodb";
import type {
  ArtworkDocument,
  GalleryDocument,
} from "../../types/documents.js";

// Every query includes the user ID, so a user can only read or change their
// own galleries, even with the ID of someone else's gallery

function galleries(db: Db) {
  return db.collection<GalleryDocument>("galleries");
}

// Returns a gallery with one page of its artworks, or null if the user has no
// gallery with this ID
export async function getGalleryPage(
  db: Db,
  userId: ObjectId,
  galleryId: ObjectId,
  limit: number,
  offset: number,
) {
  const gallery = await galleries(db).findOne({ _id: galleryId, userId });
  if (!gallery) return null;

  // Finds the saved artworks, in the order of their IDs
  const artworks = db.collection("met_artworks");
  const filter = { id: { $in: gallery.artworkIds ?? [] } };

  // Fetches one page of artworks and the total count in parallel
  const [page, totalCount] = await Promise.all([
    artworks.find(filter).sort({ id: 1 }).skip(offset).limit(limit).toArray(),
    artworks.countDocuments(filter),
  ]);

  return {
    id: gallery._id.toString(),
    title: gallery.title,
    artworks: page,
    totalCount,
  };
}

// Returns all galleries belonging to the user
export function getUserGalleries(db: Db, userId: ObjectId) {
  return galleries(db).find({ userId }).toArray();
}

export async function getProfileGalleries(
  db: Db,
  userId: ObjectId,
  limit: number,
  offset: number,
) {
  const collection = galleries(db);
  const artworkIds = { $ifNull: ["$artworkIds", []] };
  const [page, totalCount] = await Promise.all([
    collection
      .aggregate<{
        _id: ObjectId;
        title: string;
        artworkCount: number;
        coverIds: number[];
      }>([
        { $match: { userId } },
        { $sort: { _id: -1 } },
        { $skip: offset },
        { $limit: limit },
        {
          $project: {
            title: 1,
            artworkCount: { $size: artworkIds },
            coverIds: { $slice: [artworkIds, 3] },
          },
        },
      ])
      .toArray(),
    collection.countDocuments({ userId }),
  ]);

  const coverIds = [...new Set(page.flatMap((gallery) => gallery.coverIds))];
  const covers = coverIds.length
    ? await db
        .collection<ArtworkDocument>("met_artworks")
        .find({ id: { $in: coverIds } })
        .project<Pick<ArtworkDocument, "id" | "image_url">>({
          _id: 0,
          id: 1,
          image_url: 1,
        })
        .toArray()
    : [];
  const urlsById = new Map(
    covers.map((artwork) => [artwork.id, artwork.image_url]),
  );

  return {
    totalCount,
    galleries: page.map(({ _id, title, artworkCount, coverIds }) => ({
      id: _id.toString(),
      title,
      artworkCount,
      coverImageUrls: coverIds.flatMap((id) => {
        const url = urlsById.get(id);
        return url ? [url] : [];
      }),
    })),
  };
}

// Creates an empty gallery and returns it with its new ID
export async function createGallery(db: Db, userId: ObjectId, title: string) {
  const gallery: GalleryDocument = {
    userId,
    title,
    artworkIds: [],
    createdAt: new Date(),
  };
  const result = await galleries(db).insertOne(gallery);
  return { ...gallery, _id: result.insertedId };
}

// Renames a gallery and returns the updated gallery, or null if not found
export function renameGallery(
  db: Db,
  userId: ObjectId,
  galleryId: ObjectId,
  title: string,
) {
  return galleries(db).findOneAndUpdate(
    { _id: galleryId, userId },
    { $set: { title } },
    { returnDocument: "after" },
  );
}

// Deletes a gallery and returns whether it existed
export async function deleteGallery(
  db: Db,
  userId: ObjectId,
  galleryId: ObjectId,
) {
  const result = await galleries(db).deleteOne({ _id: galleryId, userId });
  return result.deletedCount > 0;
}

// Deletes every gallery belonging to the user, used when an account is deleted
export function deleteUserGalleries(db: Db, userId: ObjectId) {
  return galleries(db).deleteMany({ userId });
}

// Adds an artwork to a gallery and returns the updated gallery, or null if not
// found. $addToSet keeps an artwork from being saved twice.
export function addArtworkToGallery(
  db: Db,
  userId: ObjectId,
  galleryId: ObjectId,
  artworkId: number,
) {
  return galleries(db).findOneAndUpdate(
    { _id: galleryId, userId },
    { $addToSet: { artworkIds: artworkId } },
    { returnDocument: "after" },
  );
}

// Removes an artwork from a gallery and returns the updated gallery, or null
// if not found
export function removeArtworkFromGallery(
  db: Db,
  userId: ObjectId,
  galleryId: ObjectId,
  artworkId: number,
) {
  return galleries(db).findOneAndUpdate(
    { _id: galleryId, userId },
    { $pull: { artworkIds: artworkId } },
    { returnDocument: "after" },
  );
}
