import { useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import {
  EMPTY_CATALOGUE_FILTERS,
  readCatalogueFilters,
  writeCatalogueFilters,
} from "../../lib/catalogueSearchParams";
import type {
  CatalogueFilterActions,
  CatalogueFilters,
} from "../../types/CatalogueFilters";

// Keeps the catalogue filters in state and in the URL. Every change starts
// again from the first page of results.
export function useCatalogueFilters(setPage: (page: number) => void) {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const [filters, setFilters] = useState(() =>
    readCatalogueFilters(searchParams),
  );

  function updateUrl(params: URLSearchParams) {
    setSearchParams(params, { replace: true, state: location.state });
  }

  function changeFilters(changes: Partial<CatalogueFilters>) {
    setFilters({ ...filters, ...changes });
    setPage(1);
    updateUrl(writeCatalogueFilters(searchParams, changes));
  }

  // Replaces every filter, for quick filters and Clear all
  function replaceFilters(next: CatalogueFilters) {
    setFilters(next);
    setPage(1);
    updateUrl(writeCatalogueFilters(new URLSearchParams(), next));
  }

  function updatePageInUrl(page: number) {
    const next = new URLSearchParams(searchParams);
    if (page === 1) next.delete("page");
    else next.set("page", String(page));
    updateUrl(next);
  }

  const actions: CatalogueFilterActions = {
    onSearch: (value) => changeFilters({ search: value.trim() }),
    onArtistChange: (artists) => changeFilters({ artists }),
    onOriginChange: (origins) => changeFilters({ origins }),
    onArtPeriodChange: (artPeriods) => changeFilters({ artPeriods }),
    onSortChange: (sort) => changeFilters({ sort }),
    // A time period and a custom year range cannot be used together
    onPeriodChange: (period) =>
      changeFilters({ period, dateFrom: undefined, dateTo: undefined }),
    onDateRangeChange: (dateFrom, dateTo) =>
      changeFilters({ dateFrom, dateTo, period: undefined }),
    onApplyFilters: (values) =>
      replaceFilters({ ...EMPTY_CATALOGUE_FILTERS, ...values }),
    onReset: () => replaceFilters(EMPTY_CATALOGUE_FILTERS),
  };

  return { filters, actions, updatePageInUrl };
}
