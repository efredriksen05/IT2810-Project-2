import type { ArtworkPeriod } from "./ArtworkPeriod";
import type { ArtworkSort } from "./ArtworkSort";

export type QuickFilterValues = {
  artists?: string[];
  origins?: string[];
  artPeriods?: string[];
  sort?: ArtworkSort;
  period?: ArtworkPeriod;
  dateFrom?: number;
  dateTo?: number;
};

export type QuickFilter = {
  label: string;
  values: QuickFilterValues;
};
