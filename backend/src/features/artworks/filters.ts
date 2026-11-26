import type { Filter } from "mongodb";
import type { ArtworkDocument } from "../../types/documents.js";
import type {
  ArtworkFacet,
  ArtworkFacetFilters,
  ArtworkPeriod,
} from "./types.js";
import { comparableValue, searchWords } from "./normalizedFields.js";
import { originsOf } from "./origins.js";

// Builds a filter for artworks whose dates overlap the given years. Every
// condition uses the stored normalized years, so it can use an index.
function yearRangeFilter(from?: number, to?: number): Filter<ArtworkDocument> {
  // Treats a range given backwards, such as 1900 to 1800, as 1800 to 1900
  if (from !== undefined && to !== undefined && from > to) {
    [from, to] = [to, from];
  }

  return {
    // Requires a known start year that is not after the end of the range
    "normalized.yearStart": {
      $type: "number",
      ...(to === undefined ? {} : { $lte: to }),
    },

    // Requires the artwork to end during or after the start of the range
    ...(from === undefined ? {} : { "normalized.yearEnd": { $gte: from } }),
  };
}

// Builds a MongoDB filter based on the selected time period
export function makePeriodFilter(
  period?: ArtworkPeriod,
): Filter<ArtworkDocument> {
  switch (period) {
    // Filters artworks with a start year before 1500
    case "BEFORE_1500":
      return yearRangeFilter(undefined, 1499);

    // Filters artworks whose date range overlaps 1500–1799
    case "YEARS_1500_1799":
      return yearRangeFilter(1500, 1799);

    // Filters artworks whose date range overlaps 1800–1899
    case "YEARS_1800_1899":
      return yearRangeFilter(1800, 1899);

    // Filters artworks whose date range overlaps 1900 or later
    case "YEARS_1900_PLUS":
      return yearRangeFilter(1900);

    // Returns an empty filter if no period is selected
    default:
      return {};
  }
}

// Removes extra spaces and empty values from a list of selected filter values,
// so an empty value, for example from "?artist=" in a link, filters nothing
function selectedValues(values?: string[] | null) {
  return (values ?? []).map((value) => value.trim()).filter(Boolean);
}

/**
 * Builds a MongoDB filter based on the selected artwork filters.
 * Optionally skips one filter category using omit.
 */
export function makeArtworkFilter(
  filters: ArtworkFacetFilters,
  omit?: ArtworkFacet,
): Filter<ArtworkDocument> {
  // Stores all active filter conditions
  const parts: Filter<ArtworkDocument>[] = [];

  // Requires every search word to match the start of a word in the title or
  // artist name. A search without any letters or digits matches nothing.
  const search = filters.search?.trim() ?? "";
  if (search) {
    const words = searchWords(search);
    if (words.length === 0) parts.push({ _id: { $exists: false } });

    for (const word of words) {
      parts.push({ "normalized.searchWords": { $regex: `^${word}` } });
    }
  }

  // Filters by a single artist unless the artist filter is omitted
  if (omit !== "artists" && filters.artist) {
    parts.push({ artist_display: filters.artist });
  }

  // Filters by multiple artists, ignoring extra spaces around the names
  const artists = selectedValues(filters.artists);
  if (omit !== "artists" && artists.length) {
    parts.push({ "normalized.artist": { $in: artists } });
  }

  // Helper function for filtering by country, culture or art period, ignoring
  // extra spaces, letter case and dash style, like the filter options do
  const addNormalizedFilter = (
    facet: Exclude<ArtworkFacet, "artists" | "origins" | "time">,
    field: "country" | "culture" | "period",
    values?: string[] | null,
  ) => {
    // Skips the filter if omitted or no values are selected
    const selected = selectedValues(values);
    if (omit === facet || !selected.length) return;

    parts.push({
      [`normalized.${field}`]: { $in: selected.map(comparableValue) },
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

  // Filters by selected origins, which group countries and cultures. Old links
  // may use a raw country or culture value, so the selection is grouped too.
  const origins = selectedValues(filters.origins);
  if (omit !== "origins" && origins.length) {
    parts.push({ "normalized.origins": { $in: originsOf(...origins) } });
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
    parts.push(
      yearRangeFilter(
        filters.dateFrom ?? undefined,
        filters.dateTo ?? undefined,
      ),
    );
  }

  // Combines all active filters, or returns an empty filter if none are selected
  return parts.length ? { $and: parts } : {};
}
