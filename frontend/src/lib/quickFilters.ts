import type { CatalogueFilters } from "../types/CatalogueFilters";
import type { QuickFilter, QuickFilterValues } from "../types/QuickFilter";
import { sortSummary, timeSummary } from "./catalogueFilterOptions";

// Ready-made combinations of filters that show what the catalogue can do. The
// values must match options that exist in the data.
export const QUICK_FILTERS: QuickFilter[] = [
  {
    label: "Egypt's New Kingdom",
    values: {
      origins: ["Egypt"],
      artPeriods: ["New Kingdom"],
      period: "BEFORE_1500",
      sort: "YEAR_ASC",
    },
  },
  {
    label: "Hokusai and his school",
    values: {
      artists: ["Katsushika Hokusai", "Hokusai School"],
      origins: ["Japan"],
      artPeriods: ["Edo period (1615–1868)"],
      sort: "YEAR_DESC",
    },
  },
  {
    label: "Impressionists, 1870–1890",
    values: {
      artists: [
        "Auguste Renoir",
        "Camille Pissarro",
        "Edgar Degas",
        "Edouard Manet",
      ],
      dateFrom: 1870,
      dateTo: 1890,
      sort: "TITLE_ASC",
    },
  },
  {
    label: "Ming and Qing China",
    values: {
      origins: ["China"],
      artPeriods: ["Ming dynasty (1368–1644)", "Qing dynasty (1644–1911)"],
      period: "YEARS_1500_1799",
      sort: "YEAR_ASC",
    },
  },
];

function listSummary(values: string[] = [], plural: string) {
  if (values.length === 0) return undefined;
  return values.length === 1 ? values[0] : `${values.length} ${plural}`;
}

// A short line listing what the quick filter combines.
export function describeQuickFilter(values: QuickFilterValues) {
  return [
    listSummary(values.origins, "countries"),
    listSummary(values.artPeriods, "art periods"),
    listSummary(values.artists, "artists"),
    timeSummary(values.period, values.dateFrom, values.dateTo),
    sortSummary(values.sort),
  ]
    .filter(Boolean)
    .join(" · ");
}

// The quick filter that matches the current filters, if any
export function activeQuickFilter(current: CatalogueFilters) {
  return QUICK_FILTERS.find(({ values }) =>
    matchesQuickFilter(current, values),
  );
}

// A quick filter is active when every filter matches it exactly. The order of
// selected values does not matter, and any search text turns it off.
export function matchesQuickFilter(
  current: CatalogueFilters,
  values: QuickFilterValues,
) {
  const sameList = (a: string[] = [], b: string[] = []) =>
    a.length === b.length && a.every((value) => b.includes(value));

  return (
    !current.search &&
    sameList(current.artists, values.artists) &&
    sameList(current.origins, values.origins) &&
    sameList(current.artPeriods, values.artPeriods) &&
    current.sort === values.sort &&
    current.period === values.period &&
    current.dateFrom === values.dateFrom &&
    current.dateTo === values.dateTo
  );
}
