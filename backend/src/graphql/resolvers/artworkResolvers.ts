import type { Db } from "mongodb";
import type {
  ArtworkFacetFilters,
  ArtworkQueryArgs,
} from "../../features/artworks/types.js";
import {
  distinctArtworkValues,
  getArtists,
  getArtwork,
  getArtworks,
} from "../../features/artworks/queries.js";
import { getArtworkFilterOptions } from "../../features/artworks/filterOptions.js";

// Creates GraphQL resolvers for artwork queries
export function createArtworkResolvers(db: Db) {
  return {
    // Returns available artwork filter options and their counts
    artworkFilterOptions: (
      _: unknown,
      args: ArtworkFacetFilters & { artistSearch?: string | null },
    ) => getArtworkFilterOptions(db, args),

    // Returns unique values for each filter category
    cultures: () => distinctArtworkValues(db, "culture"),
    artPeriods: () => distinctArtworkValues(db, "period"),
    countries: () => distinctArtworkValues(db, "country"),

    // Returns a searchable and paginated list of artists
    artists: (
      _: unknown,
      args: { limit: number; offset: number; search?: string | null },
    ) => getArtists(db, args),

    // Returns a single artwork by its ID
    artwork: (_: unknown, { id }: { id: number }) => getArtwork(db, id),

    // Returns artworks with filtering, sorting and pagination
    artworks: (_: unknown, args: ArtworkQueryArgs) => getArtworks(db, args),
  };
}
