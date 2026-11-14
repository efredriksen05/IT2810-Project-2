import { useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import type { ArtworkSort } from "../../types/ArtworkSort";
import type { ArtworkPeriod } from "../../types/ArtworkPeriod";

//Handles filters and URL parameters
export function useCatalogueFilters(setPage: (page: number) => void) {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const [search, setSearch] = useState(() => searchParams.get("search") ?? "");
  const [artists, setArtists] = useState(() => searchParams.getAll("artist"));

  const [countries, setCountries] = useState(() =>
    searchParams.getAll("country"),
  );

  const [cultures, setCultures] = useState(() =>
    searchParams.getAll("culture"),
  );

  const [artPeriods, setArtPeriods] = useState(() =>
    searchParams.getAll("artPeriod"),
  );

  const [sort, setSort] = useState<ArtworkSort | undefined>(() => {
    const value = searchParams.get("sort");
    return [
      "TITLE_ASC",
      "TITLE_DESC",
      "ARTIST_ASC",
      "ARTIST_DESC",
      "YEAR_ASC",
      "YEAR_DESC",
    ].includes(value ?? "")
      ? (value as ArtworkSort)
      : undefined;
  });

  const [period, setPeriod] = useState<ArtworkPeriod | undefined>(() => {
    const value = searchParams.get("period");
    // Keep bookmarked links working after the period values were renamed.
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
  });

  const [dateFrom, setDateFrom] = useState<number | undefined>(() => {
    const value = Number(searchParams.get("dateFrom"));
    return searchParams.has("dateFrom") && Number.isFinite(value)
      ? value
      : undefined;
  });

  const [dateTo, setDateTo] = useState<number | undefined>(() => {
    const value = Number(searchParams.get("dateTo"));
    return searchParams.has("dateTo") && Number.isFinite(value)
      ? value
      : undefined;
  });

  function updateQuery(values: Record<string, string | string[] | undefined>) {
    const next = new URLSearchParams(searchParams);

    for (const [key, value] of Object.entries(values)) {
      next.delete(key);

      if (Array.isArray(value)) {
        for (const item of value) {
          next.append(key, item);
        }
      } else if (value) {
        next.set(key, value);
      }
    }

    setSearchParams(next, { replace: true, state: location.state });
  }

  function handleSearch(value: string) {
    const nextSearch = value.trim();
    setSearch(nextSearch);
    setPage(1);
    updateQuery({ search: nextSearch, page: undefined });
  }

  function handleArtistChange(value: string[]) {
    setArtists(value);
    setPage(1);
    updateQuery({ artist: value, page: undefined });
  }

  function handleCountryChange(value: string[]) {
    setCountries(value);
    setPage(1);
    updateQuery({ country: value, page: undefined });
  }

  function handleCultureChange(value: string[]) {
    setCultures(value);
    setPage(1);
    updateQuery({ culture: value, page: undefined });
  }

  function handleArtPeriodChange(value: string[]) {
    setArtPeriods(value);
    setPage(1);
    updateQuery({ artPeriod: value, page: undefined });
  }

  function handleSortChange(value: ArtworkSort | undefined) {
    setSort(value);
    setPage(1);
    updateQuery({ sort: value, page: undefined });
  }

  function handlePeriodChange(value: ArtworkPeriod | undefined) {
    setPeriod(value);
    setDateFrom(undefined);
    setDateTo(undefined);
    setPage(1);
    updateQuery({
      period: value,
      dateFrom: undefined,
      dateTo: undefined,
      page: undefined,
    });
  }

  function handleDateRangeChange(
    from: number | undefined,
    to: number | undefined,
  ) {
    setDateFrom(from);
    setDateTo(to);
    setPeriod(undefined);
    setPage(1);
    updateQuery({
      period: undefined,
      dateFrom: from === undefined ? undefined : String(from),
      dateTo: to === undefined ? undefined : String(to),
      page: undefined,
    });
  }

  function handleReset() {
    setSearch("");
    setArtists([]);
    setCountries([]);
    setCultures([]);
    setArtPeriods([]);
    setSort(undefined);
    setPeriod(undefined);
    setDateFrom(undefined);
    setDateTo(undefined);
    setPage(1);
    setSearchParams({}, { replace: true, state: location.state });
  }

  return {
    updateQuery,
    handleSearch,
    handleArtistChange,
    handleCountryChange,
    handleCultureChange,
    handleArtPeriodChange,
    handleSortChange,
    handlePeriodChange,
    handleDateRangeChange,
    handleReset,

    search,
    setSearch,
    artists,
    setArtists,
    countries,
    setCountries,
    cultures,
    setCultures,
    artPeriods,
    setArtPeriods,
    sort,
    setSort,
    period,
    setPeriod,
    dateFrom,
    setDateFrom,
    dateTo,
    setDateTo,
  };
}
