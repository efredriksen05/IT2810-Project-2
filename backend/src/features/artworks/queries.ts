import type { Db, Filter } from "mongodb";
import type { ArtworkDocument } from "../../types/documents.js";
import type { ArtworkFacetFilters, ArtworkQueryArgs } from "./types.js";
import {
  comparableText,
  makeArtworkFilter,
  makePeriodFilter,
} from "./filters.js";
import { getArtworkSort } from "./sorting.js";
import { normalizeOrigin, OTHER_ORIGIN, originsOf } from "./origins.js";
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

// Returns filter options with the number of matching artworks
async function countFacetOptions(
  db: Db,
  field: "artist_display" | "country" | "culture" | "period",
  filter: Filter<ArtworkDocument>,
  search = "",
) {
  // Prepares the search term for a case-insensitive regex search
  const escapedSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const rows = await db
    .collection<ArtworkDocument>("met_artworks")
    .aggregate<{ value: string; count: number }>([
      // Applies the currently selected filters
      { $match: filter },

      // Only includes documents where the field is a string
      { $match: { [field]: { $type: "string" } } },

      // Removes extra spaces from the field value
      { $project: { value: { $trim: { input: `$${field}` } } } },

      // Filters options by the search term or excludes empty values
      {
        $match: {
          value: { $regex: escapedSearch || "\\S", $options: "i" },
        },
      },

      // Groups identical values and counts matching artworks
      { $group: { _id: "$value", count: { $sum: 1 } } },

      // Merges values that only differ in letter case or dash style, such as
      // "Edo Period (1615-1868)" and "Edo period (1615–1868)", and shows the
      // most common spelling. Artist names keep their exact spelling.
      ...(field === "artist_display"
        ? [{ $project: { _id: 0, value: "$_id", count: 1 } }]
        : [
            { $sort: { count: -1, _id: 1 } },
            {
              $group: {
                _id: comparableText("$_id"),
                value: { $first: "$_id" },
                count: { $sum: "$count" },
              },
            },
            { $project: { _id: 0, value: 1, count: 1 } },
          ]),

      // Sorts the options alphabetically
      { $sort: { value: 1 } },
    ])
    .toArray();

  // Removes any remaining empty values
  return rows.filter(({ value }) => value.trim() !== "");
}

// Returns origin options, grouping each artwork's country and culture
async function countOriginOptions(db: Db, filter: Filter<ArtworkDocument>) {
  // Counts artworks per country and culture pair, which is a short list
  const pairs = await db
    .collection<ArtworkDocument>("met_artworks")
    .aggregate<{ _id: { country: unknown; culture: unknown }; count: number }>([
      { $match: filter },
      {
        $group: {
          _id: { country: "$country", culture: "$culture" },
          count: { $sum: 1 },
        },
      },
    ])
    .toArray();

  // Adds each pair's artworks once to every origin the pair belongs to
  const counts = new Map<string, number>();
  for (const { _id, count } of pairs) {
    for (const origin of originsOf(_id.country, _id.culture)) {
      counts.set(origin, (counts.get(origin) ?? 0) + count);
    }
  }

  // Sorts the options alphabetically, with Other last
  return [...counts]
    .map(([value, count]) => ({ value, count }))
    .sort(
      (a, b) =>
        Number(a.value === OTHER_ORIGIN) - Number(b.value === OTHER_ORIGIN) ||
        a.value.localeCompare(b.value, "en"),
    );
}

// Replaces the selected origins with every country and culture value that
// belongs to them, so the database can match the original spellings.
async function withOriginValues<T extends ArtworkFacetFilters>(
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

// Returns available filter options and their artwork counts
export async function getArtworkFilterOptions(
  db: Db,
  {
    search,
    artistSearch,
    artists,
    countries,
    cultures,
    origins,
    artPeriods,
    period,
    dateFrom,
    dateTo,
  }: ArtworkFacetFilters & { artistSearch?: string | null },
) {
  const filters = await withOriginValues(db, {
    search,
    artists,
    countries,
    cultures,
    origins,
    artPeriods,
    period,
    dateFrom,
    dateTo,
  });

  // Fetches filter options in parallel, excluding each option's own category
  const [
    artistOptions,
    countryOptions,
    cultureOptions,
    originOptions,
    artPeriodOptions,
  ] = await Promise.all([
    countFacetOptions(
      db,
      "artist_display",
      makeArtworkFilter(filters, "artists"),
      artistSearch ?? "",
    ),
    countFacetOptions(db, "country", makeArtworkFilter(filters, "countries")),
    countFacetOptions(db, "culture", makeArtworkFilter(filters, "cultures")),
    countOriginOptions(db, makeArtworkFilter(filters, "origins")),
    countFacetOptions(db, "period", makeArtworkFilter(filters, "artPeriods")),
  ]);
  // Applies all selected filters except the time filter
  const timeFilter = makeArtworkFilter(filters, "time");

  // Creates a MongoDB filter for each predefined time period
  const periodBuckets = (
    [
      "BEFORE_1500",
      "YEARS_1500_1799",
      "YEARS_1800_1899",
      "YEARS_1900_PLUS",
    ] as const
  ).map((value) => [value, makePeriodFilter(value)] as const);

  // Counts matching artworks for each time period in parallel
  const periodOptions = await Promise.all(
    periodBuckets.map(async ([value, periodFilter]) => ({
      value,
      count: await db
        .collection<ArtworkDocument>("met_artworks")
        .countDocuments(
          { $and: [timeFilter, periodFilter] },
          { collation: { locale: "en", strength: 1 } },
        ),
    })),
  );

  // Returns all filter options and excludes time periods with no matches
  return {
    artists: artistOptions,
    countries: countryOptions,
    cultures: cultureOptions,
    origins: originOptions,
    artPeriods: artPeriodOptions,
    periods: periodOptions.filter((option) => option.count > 0),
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

// Returns the earliest and latest artwork years for the date range filter
export async function getArtworkYearBounds(db: Db) {
  const [bounds] = await db
    .collection<ArtworkDocument>("met_artworks")
    .aggregate<{ minYear: number; maxYear: number }>([
      // Only includes artworks with a numeric start year
      { $match: { date_start: { $type: "number" } } },
      {
        // Finds the earliest start year and latest end year
        $group: {
          _id: null,
          minYear: { $min: "$date_start" },
          maxYear: {
            $max: {
              $cond: [
                { $isNumber: "$date_end" },
                { $max: ["$date_start", "$date_end"] },
                "$date_start",
              ],
            },
          },
        },
      },
      // Returns only the minimum and maximum years
      { $project: { _id: 0, minYear: 1, maxYear: 1 } },
    ])
    .toArray();

  // Returns null if no artworks with valid start years are found
  return bounds ?? null;
}
