import type { ApolloCache, DocumentNode } from "@apollo/client";
import { GET_GALLERY, GET_MY_GALLERIES } from "./galleryQueries";

type CachedGalleryField = "gallery" | "myGalleries";

// Builds mutation options that refetch the open gallery queries and remove
// cached results, so pages that are not open are fetched again when visited
function refreshGalleries(
  refetchQueries: DocumentNode[],
  evictFields: CachedGalleryField[] = [],
) {
  return {
    refetchQueries,
    awaitRefetchQueries: true,
    update(cache: ApolloCache) {
      if (evictFields.length === 0) return;

      for (const fieldName of evictFields) {
        cache.evict({ id: "ROOT_QUERY", fieldName });
      }
      cache.gc();
    },
  };
}

// A new gallery only changes the gallery list
export const afterGalleryCreated = refreshGalleries([GET_MY_GALLERIES]);

// Adding, removing or renaming changes the list and every page of the gallery
export const afterGalleryChanged = refreshGalleries(
  [GET_MY_GALLERIES, GET_GALLERY],
  ["gallery"],
);

// A deleted gallery must disappear from the list even when it is not open
export const afterGalleryDeleted = refreshGalleries(
  [GET_MY_GALLERIES],
  ["gallery", "myGalleries"],
);
