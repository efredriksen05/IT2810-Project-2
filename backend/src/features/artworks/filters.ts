import type { Filter } from "mongodb";
import type { ArtworkDocument } from "../../types/documents.js";
import type {
  ArtworkFacet,
  ArtworkFacetFilters,
  ArtworkPeriod,
} from "./types.js";

// Builds a MongoDB filter based on the selected time period
export function makePeriodFilter(
  period?: ArtworkPeriod,
): Filter<ArtworkDocument> {
  switch (period) {
    // Filters artworks with a start year before 1500
    case "BEFORE_1500":
      return { date_start: { $lte: 1499 } };

    // Filters artworks whose date range overlaps 1500–1799
    case "YEARS_1500_1799":
      return {
        $expr: {
          $and: [
            { $isNumber: "$date_start" },
            { $lte: ["$date_start", 1799] },
            {
              $gte: [
                {
                  $cond: [
                    { $isNumber: "$date_end" },
                    "$date_end",
                    "$date_start",
                  ],
                },
                1500,
              ],
            },
          ],
        },
      };
    // Filters artworks whose date range overlaps 1800–1899
    case "YEARS_1800_1899":
      return {
        $expr: {
          $and: [
            { $isNumber: "$date_start" },
            { $lte: ["$date_start", 1899] },
            {
              $gte: [
                {
                  $cond: [
                    { $isNumber: "$date_end" },
                    "$date_end",
                    "$date_start",
                  ],
                },
                1800,
              ],
            },
          ],
        },
      };

    // Filters artworks whose date range overlaps 1900 or later
    case "YEARS_1900_PLUS":
      return {
        $expr: {
          $and: [
            { $isNumber: "$date_start" },
            {
              $gte: [
                {
                  $cond: [
                    { $isNumber: "$date_end" },
                    "$date_end",
                    "$date_start",
                  ],
                },
                1900,
              ],
            },
          ],
        },
      };
    // Returns an empty filter if no period is selected
    default:
      return {};
  }
}

// En and em dashes are written as a plain hyphen when values are compared
const DASHES = ["–", "—"];

// Returns a value in the form used to compare filter options, so spellings
// that only differ in letter case, spacing or dash style count as the same.
export function comparableValue(value: string) {
  return DASHES.reduce(
    (text, dash) => text.replaceAll(dash, "-"),
    value.trim().toLowerCase(),
  );
}

// The same as comparableValue, as a MongoDB expression for a field.
export function comparableText(input: unknown) {
  return {
    $reduce: {
      input: DASHES,
      initialValue: { $toLower: { $trim: { input } } },
      in: {
        $replaceAll: { input: "$$value", find: "$$this", replacement: "-" },
      },
    },
  };
}

/**
 * Builds a MongoDB filter based on the selected artwork filters.
 * Optionally skips one filter category using omit.
 */
export function makeArtworkFilter(
  filters: ArtworkFacetFilters,
  omit?: ArtworkFacet,
): Filter<ArtworkDocument> {
  // Gets the search term and removes extra spaces
  const searchTerm = filters.search?.trim() ?? "";

  // Stores all active filter conditions
  const parts: Filter<ArtworkDocument>[] = [];

  // Requires every search term to match the title or artist name.
  const searchTerms = searchTerm ? searchTerm.split(/\s+/) : [];

  for (const term of searchTerms) {
    const escapedTerm = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    parts.push({
      $or: [
        { title: { $regex: escapedTerm, $options: "i" } },
        { artist_display: { $regex: escapedTerm, $options: "i" } },
      ],
    });
  }

  // Filters by a single artist unless the artist filter is omitted
  if (omit !== "artists" && filters.artist) {
    parts.push({ artist_display: filters.artist });
  }

  // Filters by multiple artists and removes extra spaces from artist names
  if (omit !== "artists" && filters.artists?.length) {
    parts.push({
      $expr: {
        $in: [
          { $trim: { input: { $ifNull: ["$artist_display", ""] } } },
          filters.artists,
        ],
      },
    });
  }

  // Helper function for filtering by country, culture or art period
  const addNormalizedFilter = (
    facet: Exclude<ArtworkFacet, "artists" | "origins" | "time">,
    field: "country" | "culture" | "period",
    values?: string[] | null,
  ) => {
    // Skips the filter if omitted or no values are selected
    if (omit === facet || !values?.length) return;

    // Checks if the field value matches any selected value, ignoring extra
    // spaces, missing values, letter case and dash style, like the options do
    parts.push({
      $expr: {
        $in: [
          comparableText({ $ifNull: [`$${field}`, ""] }),
          values.map(comparableValue),
        ],
      },
    });
  };

  // Filters by selected countries (supports one or multiple countries)
  addNormalizedFilter(
    "countries",
    "country",
    filters.countries?.length
      ? filters.countries
      : filters.country
        ? [filters.country]
        : undefined,
  );

  // Filters by selected cultures (supports one or multiple cultures)
  addNormalizedFilter(
    "cultures",
    "culture",
    filters.cultures?.length
      ? filters.cultures
      : filters.culture
        ? [filters.culture]
        : undefined,
  );

  // Filters by selected origins, which match either the country or the culture.
  // An empty list means the selected origins match no artworks.
  if (omit !== "origins" && filters.originValues) {
    const values = filters.originValues;
    parts.push({
      $or: (["country", "culture"] as const).map((field) => ({
        $expr: {
          $in: [{ $trim: { input: { $ifNull: [`$${field}`, ""] } } }, values],
        },
      })),
    });
  }

  // Filters by selected art periods (supports one or multiple periods)
  addNormalizedFilter(
    "artPeriods",
    "period",
    filters.artPeriods?.length
      ? filters.artPeriods
      : filters.artPeriod
        ? [filters.artPeriod]
        : undefined,
  );

  // Adds the selected time period filter unless time is omitted
  if (omit !== "time" && filters.period) {
    parts.push(makePeriodFilter(filters.period));
  }

  // Filters artworks by a custom date range if provided
  if (
    omit !== "time" &&
    (typeof filters.dateFrom === "number" || typeof filters.dateTo === "number")
  ) {
    parts.push({
      $expr: {
        $and: [
          // Checks that the artwork has a numeric start year
          { $isNumber: "$date_start" },

          // Checks that the artwork starts before or during the selected end year
          ...(typeof filters.dateTo === "number"
            ? [{ $lte: ["$date_start", filters.dateTo] }]
            : []),

          // Checks that the artwork ends after or during the selected start year
          // Uses date_start if date_end is missing or not a number
          ...(typeof filters.dateFrom === "number"
            ? [
                {
                  $gte: [
                    {
                      $cond: [
                        { $isNumber: "$date_end" },
                        "$date_end",
                        "$date_start",
                      ],
                    },
                    filters.dateFrom,
                  ],
                },
              ]
            : []),
        ],
      },
    });
  }

  // Combines all active filters, or returns an empty filter if none are selected
  return parts.length ? { $and: parts } : {};
}
