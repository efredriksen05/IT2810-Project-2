import type { WithId } from "mongodb";
import type { GalleryDocument } from "../../types/documents.js";

// Converts a MongoDB gallery document into a frontend-friendly object
export function toGallery(gallery: WithId<GalleryDocument>) {
  return {
    id: gallery._id.toString(),
    userId: gallery.userId.toString(),
    title: gallery.title,
    artworkIds: gallery.artworkIds,
  };
}
