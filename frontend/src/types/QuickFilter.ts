import type { CatalogueFilters } from "./CatalogueFilters";

// A quick filter sets any of the filters except the search text
export type QuickFilterValues = Partial<Omit<CatalogueFilters, "search">>;

export type QuickFilter = {
  label: string;
  values: QuickFilterValues;
};
