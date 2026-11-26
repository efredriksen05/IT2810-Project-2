import type { AnyBulkWriteOperation, Db } from "mongodb";
import type {
  ArtworkDocument,
  NormalizedArtworkFields,
} from "../../types/documents.js";
import { originsOf } from "./origins.js";

// Raised whenever the derived fields change, so stored artworks are updated
export const NORMALIZED_FIELDS_VERSION = 1;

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

// Splits text into lowercase words without accents, so "Cézanne" and
// "Jean-Baptiste" can be found by searching "cezanne" or "baptiste"
export function searchWords(text: string) {
  const words = text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
  return [...new Set(words)];
}

// Returns a trimmed value, or null when the field is missing or empty
function trimmedText(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

// Returns a comparable value, or null when the field is missing or empty
function comparableText(value: unknown) {
  const text = trimmedText(value);
  return text === null ? null : comparableValue(text);
}

// Builds the derived search, filter and sort fields for one artwork
export function buildNormalizedFields(
  artwork: Pick<
    ArtworkDocument,
    | "title"
    | "artist_display"
    | "country"
    | "culture"
    | "period"
    | "date_start"
    | "date_end"
  >,
): NormalizedArtworkFields {
  const artist = trimmedText(artwork.artist_display);
  const yearStart =
    typeof artwork.date_start === "number" ? artwork.date_start : null;

  return {
    version: NORMALIZED_FIELDS_VERSION,

    // Words from the title and artist name, matched from the start of a word
    searchWords: searchWords(`${artwork.title ?? ""} ${artist ?? ""}`),

    // Filter values in the same form as the selected options
    artist,
    country: comparableText(artwork.country),
    culture: comparableText(artwork.culture),
    period: comparableText(artwork.period),
    origins: originsOf(artwork.country, artwork.culture),

    // Uses the start year as the end year when no end year is known
    yearStart,
    yearEnd:
      yearStart === null
        ? null
        : typeof artwork.date_end === "number"
          ? artwork.date_end
          : yearStart,

    // Sort keys; unknown dates and artists are sorted last
    dateUnknown: yearStart === null ? 1 : 0,
    titleSort: (artwork.title ?? "").replace(/["“”]/g, ""),
    artistSort: artist ?? "",
    artistUnknown: ["", "unknown"].includes((artist ?? "").toLowerCase())
      ? 1
      : 0,
  };
}

// Adds or updates the derived fields on artworks that are missing them or
// have an older version. Without write, it only counts what would change.
export async function syncNormalizedFields(db: Db, { write = true } = {}) {
  const collection = db.collection<ArtworkDocument>("met_artworks");

  // Finds artworks without derived fields of the current version
  const outdated = { "normalized.version": { $ne: NORMALIZED_FIELDS_VERSION } };
  const count = await collection.countDocuments(outdated);
  if (!write || count === 0) return { outdated: count, updated: 0 };

  // Updates the artworks in batches to keep each request small
  let updated = 0;
  let batch: AnyBulkWriteOperation<ArtworkDocument>[] = [];
  for await (const artwork of collection.find(outdated)) {
    batch.push({
      updateOne: {
        filter: { _id: artwork._id },
        update: { $set: { normalized: buildNormalizedFields(artwork) } },
      },
    });
    if (batch.length === 1000) {
      updated += (await collection.bulkWrite(batch)).modifiedCount;
      batch = [];
    }
  }
  if (batch.length > 0) {
    updated += (await collection.bulkWrite(batch)).modifiedCount;
  }

  return { outdated: count, updated };
}
