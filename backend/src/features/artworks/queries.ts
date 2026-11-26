import type { Db } from "mongodb";
import type { ArtworkDocument } from "../../types/documents.js";
import type { ArtworkQueryArgs } from "./types.js";
import { ARTWORK_COLLATION } from "./collation.js";
import { makeArtworkFilter } from "./filters.js";
import { getArtworkSort } from "./sorting.js";
import { validatePagination } from "../../validation/pagination.js";

// Returns a single artwork by its ID, or null if it does not exist
export function getArtwork(db: Db, id: number) {
  return db.collection<ArtworkDocument>("met_artworks").findOne({ id });
}

// Returns unique, non-empty values for a selected artwork field
export async function distinctArtworkValues(
  db: Db,
  field: "country" | "culture" | "period",
) {
  const values = await db
    .collection<ArtworkDocument>("met_artworks")
    .aggregate<{ name: string }>([
      // Only includes documents where the field contains a string
      { $match: { [field]: { $type: "string" } } },

      // Removes extra spaces from the field value
      { $project: { name: { $trim: { input: `$${field}` } } } },

      // Excludes empty values
      { $match: { name: { $regex: "\\S" } } },

      // Groups identical values to avoid duplicates
      { $group: { _id: "$name" } },

      // Sorts the values alphabetically
      { $sort: { _id: 1 } },

      // Renames _id to name
      { $project: { _id: 0, name: "$_id" } },
    ])
    .toArray();

  // Returns an array containing only the names
  return values.map(({ name }) => name);
}

// Returns a searchable and paginated list of unique artist names
export async function getArtists(
  db: Db,
  {
    limit,
    offset,
    search,
  }: { limit: number; offset: number; search?: string | null },
) {
  // Validates the pagination values
  validatePagination(limit, offset);
  const collection = db.collection<ArtworkDocument>("met_artworks");
  const searchTerm = search?.trim() ?? "";

  // Prepares the search term and escapes special characters
  const escapedSearchTerm = searchTerm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  const artists = await collection
    .aggregate<{ name: string }>([
      // Only includes documents with artist names stored as strings
      {
        $match: {
          artist_display: { $type: "string" },
        },
      },

      // Removes extra spaces from artist names
      {
        $project: {
          name: { $trim: { input: "$artist_display" } },
        },
      },

      // Searches for artist names, ignoring uppercase and lowercase
      {
        $match: {
          name: {
            $regex: escapedSearchTerm,
            $options: "i",
          },
        },
      },

      // Excludes empty artist names
      {
        $match: {
          name: { $regex: "\\S" },
        },
      },

      // Groups identical artist names to remove duplicates
      {
        $group: {
          _id: "$name",
        },
      },

      // Sorts artists alphabetically
      { $sort: { _id: 1 } },

      // Applies pagination
      { $skip: offset },
      { $limit: limit },

      // Renames _id to name
      {
        $project: {
          _id: 0,
          name: "$_id",
        },
      },
    ])
    .toArray();

  // Returns an array of artist names
  return artists.map((artist) => artist.name);
}

// Returns artworks with filtering, sorting and pagination
export async function getArtworks(db: Db, args: ArtworkQueryArgs) {
  const { limit, offset, sort } = args;
  const searchTerm = args.search?.trim() ?? "";
  const prioritizeExactTitle = searchTerm.length > 0 && !sort;
  const escapedSearchTerm = searchTerm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  // Validates the pagination values
  validatePagination(limit, offset);
  const collection = db.collection<ArtworkDocument>("met_artworks");

  // Builds the MongoDB filter based on the selected options
  const filter = makeArtworkFilter(args);

  // Gets the selected sort order. Exact title matches are only ranked first
  // for searches, which keeps the other sort orders able to use an index.
  const sortOrder: Record<string, 1 | -1> = prioritizeExactTitle
    ? { exactTitleMatch: 1, ...getArtworkSort(sort) }
    : getArtworkSort(sort);

  // Fetches the artworks and total matching count in parallel
  const [artworks, totalCount] = await Promise.all([
    collection
      .aggregate(
        [
          // Applies the selected filters
          { $match: filter },

          // Marks titles that exactly match the search so they come first
          ...(prioritizeExactTitle
            ? [
                {
                  $set: {
                    exactTitleMatch: {
                      $cond: [
                        {
                          $regexMatch: {
                            input: { $ifNull: ["$title", ""] },
                            regex: `^${escapedSearchTerm}$`,
                            options: "i",
                          },
                        },
                        0,
                        1,
                      ],
                    },
                  },
                },
              ]
            : []),

          // Sorts artworks using the stored sort keys
          { $sort: sortOrder },

          // Applies pagination
          { $skip: offset },
          { $limit: limit },

          // Removes fields that are only used for searching and sorting
          { $unset: ["exactTitleMatch", "normalized"] },
        ],
        // Uses case-insensitive comparisons, like the indexes
        { collation: ARTWORK_COLLATION },
      )
      .toArray(),

    // Counts all matching artworks without pagination. Without filters the
    // count is read from the collection metadata instead of every artwork.
    Object.keys(filter).length === 0
      ? collection.estimatedDocumentCount()
      : collection.countDocuments(filter, { collation: ARTWORK_COLLATION }),
  ]);

  // Returns the artworks and the total number of matching results
  return {
    artworks,
    totalCount,
  };
}
