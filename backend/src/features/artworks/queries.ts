import type { Db } from "mongodb";
import type { ArtworkDocument } from "../../types/documents.js";
import type { ArtworkFacetFilters, ArtworkQueryArgs } from "./types.js";
import { makeArtworkFilter } from "./filters.js";
import { getArtworkSort } from "./sorting.js";
import { normalizeOrigin, originsOf } from "./origins.js";
import { validatePagination } from "../../validation/pagination.js";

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

// Replaces the selected origins with every country and culture value that
// belongs to them, so the database can match the original spellings.
export async function withOriginValues<T extends ArtworkFacetFilters>(
  db: Db,
  filters: T,
): Promise<T> {
  if (!filters.origins?.length) return filters;

  const selected = new Set(originsOf(...filters.origins));
  const values = [
    ...(await distinctArtworkValues(db, "country")),
    ...(await distinctArtworkValues(db, "culture")),
  ];

  return {
    ...filters,
    originValues: values.filter((value) =>
      normalizeOrigin(value).some((origin) => selected.has(origin)),
    ),
  };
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
  const filter = makeArtworkFilter(await withOriginValues(db, args));

  // Gets the selected sort order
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

          // Creates temporary fields to handle sorting
          {
            $set: {
              ...(prioritizeExactTitle
                ? {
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
                  }
                : {}),
              // Marks artworks with missing dates so they can be sorted separately
              dateUnknown: {
                $cond: [{ $isNumber: "$date_start" }, 0, 1],
              },

              // Marks artworks with missing or unknown artist names
              artistUnknown: {
                $cond: [
                  {
                    $in: [
                      {
                        $toLower: {
                          $trim: {
                            input: {
                              $ifNull: ["$artist_display", ""],
                            },
                          },
                        },
                      },
                      ["", "unknown"],
                    ],
                  },
                  1,
                  0,
                ],
              },
              // Removes quotation marks from titles for sorting
              titleSort: {
                $reduce: {
                  input: ['"', "“", "”"],
                  initialValue: "$title",
                  in: {
                    $replaceAll: {
                      input: "$$value",
                      find: "$$this",
                      replacement: "",
                    },
                  },
                },
              },
            },
          },
          // Sorts artworks using the selected sort order
          { $sort: sortOrder },

          // Applies pagination
          { $skip: offset },
          { $limit: limit },

          // Removes temporary sorting fields from the results
          {
            $unset: [
              "titleSort",
              "artistUnknown",
              "dateUnknown",
              "exactTitleMatch",
            ],
          },
        ],
        // Uses case-insensitive comparisons when supported by the operation
        {
          collation: {
            locale: "en",
            strength: 1,
          },
        },
      )
      .toArray(),

    // Counts all matching artworks without pagination
    collection.countDocuments(filter, {
      collation: {
        locale: "en",
        strength: 1,
      },
    }),
  ]);

  // Returns the artworks and the total number of matching results
  return {
    artworks,
    totalCount,
  };
}
