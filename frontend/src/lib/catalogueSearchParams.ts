import type { ArtworkPeriod } from "../types/ArtworkPeriod";
import type { ArtworkSort } from "../types/ArtworkSort";
import type { CatalogueFilters } from "../types/CatalogueFilters";

export const EMPTY_CATALOGUE_FILTERS: CatalogueFilters = {
  search: "",
  artists: [],
  origins: [],
  artPeriods: [],
};

// The URL parameter for each filter. The order decides the order in the URL.
const PARAM_NAMES: Record<keyof CatalogueFilters, string> = {
  search: "search",
  artists: "artist",
  origins: "origin",
  artPeriods: "artPeriod",
  sort: "sort",
  period: "period",
  dateFrom: "dateFrom",
  dateTo: "dateTo",
};

const SORTS: ArtworkSort[] = [
  "TITLE_ASC",
  "TITLE_DESC",
  "ARTIST_ASC",
  "ARTIST_DESC",
  "YEAR_ASC",
  "YEAR_DESC",
];

function readSort(value: string | null) {
  return SORTS.find((sort) => sort === value);
}

// Bookmarked links may still use the period names from before they were renamed
function readPeriod(value: string | null): ArtworkPeriod | undefined {
  switch (value) {
    case "CENTURY_19":
    case "YEARS_1800_1899":
      return "YEARS_1800_1899";
    case "CENTURY_20_PLUS":
    case "YEARS_1900_PLUS":
      return "YEARS_1900_PLUS";
    case "BEFORE_1500":
    case "YEARS_1500_1799":
      return value;
    default:
      return undefined;
  }
}

// Reads every value of a list parameter, leaving out empty ones such as the
// value in "?artist="
function readList(params: URLSearchParams, name: string) {
  return params
    .getAll(name)
    .map((value) => value.trim())
    .filter(Boolean);
}

function readYear(params: URLSearchParams, name: string) {
  const text = params.get(name)?.trim();
  if (!text) return undefined;

  const value = Number(text);
  return Number.isFinite(value) ? value : undefined;
}

// Reads the filters from the URL and ignores values the catalogue does not
// support, so an edited or outdated link still opens a working catalogue
export function readCatalogueFilters(
  params: URLSearchParams,
): CatalogueFilters {
  // A range written backwards in the URL is read the right way round
  let dateFrom = readYear(params, "dateFrom");
  let dateTo = readYear(params, "dateTo");
  if (dateFrom !== undefined && dateTo !== undefined && dateFrom > dateTo) {
    [dateFrom, dateTo] = [dateTo, dateFrom];
  }

  return {
    search: params.get("search") ?? "",
    artists: readList(params, "artist"),
    // Origin replaced the country and culture filters, so old links still work
    origins: [
      ...new Set([
        ...readList(params, "origin"),
        ...readList(params, "country"),
        ...readList(params, "culture"),
      ]),
    ],
    artPeriods: readList(params, "artPeriod"),
    sort: readSort(params.get("sort")),
    period: readPeriod(params.get("period")),
    dateFrom,
    dateTo,
  };
}

// Returns a copy of the URL parameters with the changed filters written in.
// Other parameters stay as they are, except the page, which starts over.
export function writeCatalogueFilters(
  params: URLSearchParams,
  changes: Partial<CatalogueFilters>,
) {
  const next = new URLSearchParams(params);
  next.delete("page");

  for (const key of Object.keys(PARAM_NAMES) as (keyof CatalogueFilters)[]) {
    if (!(key in changes)) continue;

    const name = PARAM_NAMES[key];
    const value = changes[key];
    next.delete(name);
    if (key === "origins") {
      next.delete("country");
      next.delete("culture");
    }

    if (Array.isArray(value)) {
      for (const item of value) next.append(name, item);
    } else if (value !== undefined && value !== "") {
      next.set(name, String(value));
    }
  }

  return next;
}
