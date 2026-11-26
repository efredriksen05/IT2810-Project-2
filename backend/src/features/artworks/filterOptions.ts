import type { Db, Filter } from "mongodb";
import type { ArtworkDocument } from "../../types/documents.js";
import type { ArtworkFacetFilters } from "./types.js";
import {
  comparableText,
  makeArtworkFilter,
  makePeriodFilter,
} from "./filters.js";
import { OTHER_ORIGIN, originsOf } from "./origins.js";
import { withOriginValues } from "./queries.js";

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

  // Counts matching artworks for each time period and finds the year range of
  // the matching artworks in parallel, both without the time filter itself
  const [periodOptions, yearBounds] = await Promise.all([
    Promise.all(
      periodBuckets.map(async ([value, periodFilter]) => ({
        value,
        count: await db
          .collection<ArtworkDocument>("met_artworks")
          .countDocuments(
            { $and: [timeFilter, periodFilter] },
            { collation: { locale: "en", strength: 1 } },
          ),
      })),
    ),
    getArtworkYearBounds(db, timeFilter),
  ]);

  // Returns all filter options and excludes time periods with no matches
  return {
    artists: artistOptions,
    countries: countryOptions,
    cultures: cultureOptions,
    origins: originOptions,
    artPeriods: artPeriodOptions,
    periods: periodOptions.filter((option) => option.count > 0),
    yearBounds,
  };
}

// Returns the earliest and latest year among the artworks matching the filter
export async function getArtworkYearBounds(
  db: Db,
  filter: Filter<ArtworkDocument> = {},
) {
  const [bounds] = await db
    .collection<ArtworkDocument>("met_artworks")
    .aggregate<{ minYear: number; maxYear: number }>([
      // Applies the currently selected filters
      { $match: filter },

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

  // Returns null if no matching artworks have a valid start year
  return bounds ?? null;
}
