import type { ApolloCache, ObservableQuery } from "@apollo/client";

type CachedGalleryField = "gallery" | "myGalleries" | "profileGalleries";

// Builds mutation options that refetch the open gallery queries and remove
// cached results, so pages that are not open are fetched again when visited
function refreshGalleries(evictFields: CachedGalleryField[]) {
  return {
    onQueryUpdated(query: ObservableQuery) {
      return query.refetch();
    },
    update(cache: ApolloCache) {
      for (const fieldName of evictFields) {
        cache.evict({ id: "ROOT_QUERY", fieldName });
      }
      cache.gc();
    },
  };
}

// A new gallery only changes the gallery list
export const afterGalleryCreated = refreshGalleries([
  "myGalleries",
  "profileGalleries",
]);

// Adding, removing or renaming changes the list and every page of the gallery
export const afterGalleryChanged = refreshGalleries([
  "gallery",
  "myGalleries",
  "profileGalleries",
]);

export function afterGalleryDeleted(galleryId: string) {
  return {
    ...afterGalleryChanged,
    onQueryUpdated(query: ObservableQuery) {
      if (
        query.queryName === "GetGallery" &&
        query.variables.id === galleryId
      ) {
        return false;
      }
      return query.refetch();
    },
  };
}
