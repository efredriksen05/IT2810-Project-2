import { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import ArtworkGrid from "../components/ArtworkGrid";
import Hero from "../components/Hero";
import Pagination from "../components/Pagination";
import { useArtworks } from "../hooks/useArtworks";
import CatalogueControls from "../components/CatalogueControls";
import type { ArtworkSort } from "../types/ArtworkSort";
import type { ArtworkPeriod } from "../types/ArtworkPeriod";

const PAGE_SIZE = 12;
const MIN_ARTWORK_YEAR = -8000;
const MAX_ARTWORK_YEAR = new Date().getFullYear();

export default function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [page, setPage] = useState(() => Math.max(1, Number(searchParams.get("page")) || 1));
  const [search, setSearch] = useState(() => searchParams.get("search") ?? "");
  const [artists, setArtists] = useState(() => searchParams.getAll("artist"));
  const [countries, setCountries] = useState(() => searchParams.getAll("country"));
  const [cultures, setCultures] = useState(() => searchParams.getAll("culture"));
  const [artPeriods, setArtPeriods] = useState(() => searchParams.getAll("artPeriod"));
  const [sort, setSort] = useState<ArtworkSort | undefined>(() => {
    const value = searchParams.get("sort");
    return ["TITLE_ASC", "TITLE_DESC", "ARTIST_ASC", "ARTIST_DESC", "YEAR_ASC", "YEAR_DESC"].includes(value ?? "")
      ? (value as ArtworkSort)
      : undefined;
  });
  const [period, setPeriod] = useState<ArtworkPeriod | undefined>(() => {
    const value = searchParams.get("period");
    return ["BEFORE_1500", "YEARS_1500_1799", "CENTURY_19", "CENTURY_20_PLUS"].includes(value ?? "")
      ? (value as ArtworkPeriod)
      : undefined;
  });
  const [dateFrom, setDateFrom] = useState<number | undefined>(() => {
    const value = Number(searchParams.get("dateFrom"));
    return searchParams.has("dateFrom") && Number.isFinite(value) ? value : undefined;
  });
  const [dateTo, setDateTo] = useState<number | undefined>(() => {
    const value = Number(searchParams.get("dateTo"));
    return searchParams.has("dateTo") && Number.isFinite(value) ? value : undefined;
  });
  const [showLoading, setShowLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [paginationVisible, setPaginationVisible] = useState(false);
  const paginationRef = useRef<HTMLDivElement>(null);
  const artworkResultsRef = useRef<HTMLDivElement>(null);
  const shouldScrollToPageRef = useRef(false);

  function handleExploreArtworks() {
    const targetId = window.matchMedia("(min-width: 1024px)").matches
      ? "catalogue-controls"
      : "artwork-catalogue";
    document.getElementById(targetId)?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "start",
    });
  }

  function updateQuery(values: Record<string, string | string[] | undefined>) {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(values)) {
      next.delete(key);
      if (Array.isArray(value)) {
        for (const item of value) next.append(key, item);
      } else if (value) {
        next.set(key, value);
      }
    }
    setSearchParams(next, { replace: true });
  }

  const { artworks, totalCount, loading, error } = useArtworks(
    page,
    PAGE_SIZE,
    search,
    artists,
    countries,
    cultures,
    artPeriods,
    sort,
    period,
    dateFrom,
    dateTo,
  );
  useEffect(() => {
    if (!loading) return;

    const timer = window.setTimeout(() => {
      setShowLoading(true);
    }, 300);

    return () => {
      window.clearTimeout(timer);
    };
  }, [loading]);

  useEffect(() => {
    const pagination = paginationRef.current;
    if (!pagination || typeof IntersectionObserver === "undefined") {
      setPaginationVisible(false);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => setPaginationVisible(entry.isIntersecting),
      { rootMargin: "0px 0px 96px 0px" },
    );
    observer.observe(pagination);

    return () => observer.disconnect();
  }, [totalCount, error]);

  useEffect(() => {
    if (!shouldScrollToPageRef.current) return;
    shouldScrollToPageRef.current = false;

    window.requestAnimationFrame(() => {
      artworkResultsRef.current?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "start",
      });
    });
  }, [page]);

  // Made with help from AI.
  const totalPages = Math.ceil(totalCount / PAGE_SIZE);
  useEffect(() => {
    if (loading) return;

    let returnScrollY = location.state?.restoreScrollY;
    if (typeof returnScrollY !== "number") {
      try {
        const savedPosition = sessionStorage.getItem("catalogue-return");
        if (savedPosition) {
          const parsed = JSON.parse(savedPosition) as { url?: string; scrollY?: number };
          if (`${location.pathname}${location.search}` === parsed.url) {
            returnScrollY = parsed.scrollY;
          }
          sessionStorage.removeItem("catalogue-return");
        }
      } catch {
      }
    } else {
      try {
        sessionStorage.removeItem("catalogue-return");
      } catch {
      }
    }

    if (typeof returnScrollY !== "number") return;

    window.requestAnimationFrame(() => {
      window.scrollTo(0, returnScrollY);
    });
    if (location.state?.restoreScrollY !== undefined) {
      navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
    }
  }, [loading, location.key, location.pathname, location.search, location.state, navigate]);

  function handleSearch(value: string) {
    setShowLoading(false);
    const nextSearch = value.trim();
    setSearch(nextSearch);
    setPage(1);
    updateQuery({ search: nextSearch, page: undefined });
  }

  function handleArtistChange(value: string[]) {
    setShowLoading(false);
    setArtists(value);
    setPage(1);
    updateQuery({ artist: value, page: undefined });
  }

  function handleCountryChange(value: string[]) {
    setShowLoading(false);
    setCountries(value);
    setPage(1);
    updateQuery({ country: value, page: undefined });
  }

  function handleCultureChange(value: string[]) {
    setShowLoading(false);
    setCultures(value);
    setPage(1);
    updateQuery({ culture: value, page: undefined });
  }

  function handleArtPeriodChange(value: string[]) {
    setShowLoading(false);
    setArtPeriods(value);
    setPage(1);
    updateQuery({ artPeriod: value, page: undefined });
  }

  function handleSortChange(value: ArtworkSort | undefined) {
    setShowLoading(false);
    setSort(value);
    setPage(1);
    updateQuery({ sort: value, page: undefined });
  }

  function handlePeriodChange(value: ArtworkPeriod | undefined) {
    setShowLoading(false);
    setPeriod(value);
    setDateFrom(undefined);
    setDateTo(undefined);
    setPage(1);
    updateQuery({ period: value, dateFrom: undefined, dateTo: undefined, page: undefined });
  }

  function handleDateRangeChange(from: number | undefined, to: number | undefined) {
    setShowLoading(false);
    setDateFrom(from);
    setDateTo(to);
    setPeriod(undefined);
    setPage(1);
    updateQuery({ period: undefined, dateFrom: from === undefined ? undefined : String(from), dateTo: to === undefined ? undefined : String(to), page: undefined });
  }

  function handlePageChange(value: number) {
    setShowLoading(false);
    shouldScrollToPageRef.current = value > page;
    setPage(value);
    updateQuery({ page: value === 1 ? undefined : String(value) });
  }

  function handleReset() {
    setShowLoading(false);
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
    setSearchParams({}, { replace: true });
  }

  return (
    <main>
      <Hero onExploreClick={handleExploreArtworks} />

      <section
        id="artwork-catalogue"
        className="mx-3 lg:mx-8 lg:grid lg:pt-36 lg:transition-[grid-template-columns,column-gap] lg:duration-300 lg:ease-out motion-reduce:lg:transition-none"
        style={{
          gridTemplateColumns: showFilters
            ? "285px minmax(0, 1fr)"
            : "0px minmax(0, 1fr)",
          columnGap: showFilters ? "1.5rem" : "0rem",
        }}
        aria-label="Artworks"
      >
        <CatalogueControls
          search={search}
          onSearch={handleSearch}
          artists={artists}
          onArtistChange={handleArtistChange}
          countries={countries}
          onCountryChange={handleCountryChange}
          cultures={cultures}
          onCultureChange={handleCultureChange}
          artPeriods={artPeriods}
          onArtPeriodChange={handleArtPeriodChange}
          sort={sort}
          onSortChange={handleSortChange}
          period={period}
          onPeriodChange={handlePeriodChange}
          dateFrom={dateFrom}
          dateTo={dateTo}
          onDateRangeChange={handleDateRangeChange}
          minYear={MIN_ARTWORK_YEAR}
          maxYear={MAX_ARTWORK_YEAR}
          totalCount={totalCount}
          onReset={handleReset}
          showFilters={showFilters}
          onToggleFilters={() => setShowFilters((current) => !current)}
          paginationVisible={paginationVisible}
        />
        <div className="min-h-6 text-sm text-gray-600 dark:text-gray-400 lg:col-start-2 lg:row-start-2">
          {error && <p role="alert">Error: {error}</p>}
          <p role="status">{loading && showLoading ? "Loading artworks..." : ""}</p>
        </div>

        <div ref={artworkResultsRef} className="min-w-0 scroll-mt-6 lg:scroll-mt-24 lg:col-start-2 lg:row-start-3 lg:[&_.artwork-grid]:!mx-0" aria-busy={loading}>
          {!error && artworks.length > 0 && <ArtworkGrid artworks={artworks} />}

          {!loading && !error && artworks.length === 0 && (
            <p className="my-8 text-gray-600 dark:text-gray-400">
              No artworks match your search and filters. Try changing your
              selections or use Clear all.
            </p>
          )}
        </div>

        {!error && totalPages > 1 && (
          <div ref={paginationRef} className="lg:col-start-2 lg:row-start-4">
            <Pagination
              page={page}
              totalPages={totalPages}
              onPageChange={handlePageChange}
            />
          </div>
        )}
      </section>
    </main>
  );
}
