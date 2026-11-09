import { useState, useEffect, useRef } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { CircleUserRound } from "lucide-react";
import ArtworkGrid from "../components/ArtworkGrid";
import Hero from "../components/Hero";
import Pagination from "../components/Pagination";
import { useArtworks } from "../hooks/useArtworks";

import CatalogueControls from "../components/CatalogueControls";
import ThemeToggleButton from "../components/ThemeToggleButton";
import type { ArtworkSort } from "../types/ArtworkSort";
import type { ArtworkPeriod } from "../types/ArtworkPeriod";
import { useAuthStore } from "../store/authStore";
import { useDelayedLoading } from "../hooks/useDelayedLoading";

const PAGE_SIZE = 12;
const MIN_ARTWORK_YEAR = -8000;
const MAX_ARTWORK_YEAR = new Date().getFullYear();

export default function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [page, setPage] = useState(() =>
    Math.max(1, Number(searchParams.get("page")) || 1),
  );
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
    return [
      "BEFORE_1500",
      "YEARS_1500_1799",
      "CENTURY_19",
      "CENTURY_20_PLUS",
    ].includes(value ?? "")
      ? (value as ArtworkPeriod)
      : undefined;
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
  const [showFilters, setShowFilters] = useState(false);
  const [paginationVisible, setPaginationVisible] = useState(false);
  const [galleryVisible, setGalleryVisible] = useState(false);
  const catalogueRef = useRef<HTMLElement>(null);
  const paginationRef = useRef<HTMLDivElement>(null);
  const artworkResultsRef = useRef<HTMLDivElement>(null);
  const shouldScrollToPageRef = useRef(false);
  const isLoggedIn = useAuthStore((state) => Boolean(state.token));

  function handleExploreArtworks() {
    const targetId = window.matchMedia("(min-width: 1024px)").matches
      ? "catalogue-controls"
      : "artwork-catalogue";
    document.getElementById(targetId)?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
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

  const showLoading = useDelayedLoading(loading);

  useEffect(() => {
    const catalogue = catalogueRef.current;
    if (!catalogue || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      ([entry]) => setGalleryVisible(entry.isIntersecting),
      { threshold: 0.01 },
    );
    observer.observe(catalogue);
    return () => observer.disconnect();
  }, []);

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
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
        block: "start",
      });
    });
  }, [page]);

  // Made with help from AI.
  const totalPages = Math.ceil(totalCount / PAGE_SIZE);
  useEffect(() => {
    if (loading) return;

    let returnScrollY: number | undefined;
    try {
      const savedPosition = sessionStorage.getItem("catalogue-return");
      if (savedPosition) {
        const parsed = JSON.parse(savedPosition) as {
          url?: string;
          scrollY?: number;
        };
        if (`${location.pathname}${location.search}` === parsed.url) {
          returnScrollY = parsed.scrollY;
        }
        sessionStorage.removeItem("catalogue-return");
      }
    } catch {
      // Ignore invalid sessionStorage data and use fallback.
    }
    if (typeof returnScrollY !== "number") {
      returnScrollY = location.state?.restoreScrollY;
    }

    if (typeof returnScrollY !== "number") return;

    window.requestAnimationFrame(() => {
      window.scrollTo(0, returnScrollY);
    });
    if (location.state?.restoreScrollY !== undefined) {
      navigate(`${location.pathname}${location.search}`, {
        replace: true,
        state: null,
      });
    }
  }, [
    loading,
    location.key,
    location.pathname,
    location.search,
    location.state,
    navigate,
  ]);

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

  function handlePageChange(value: number) {
    shouldScrollToPageRef.current = value > page;
    setPage(value);
    updateQuery({ page: value === 1 ? undefined : String(value) });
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
    setSearchParams({}, { replace: true });
  }

  return (
    <main>
      <div className="sticky top-0 z-40 flex h-14 items-center justify-end gap-2 border-b border-white/25 bg-white/55 px-4 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-[#171615]/30 lg:hidden">
        <Link
          to={isLoggedIn ? "/profile" : "/login"}
          aria-label={isLoggedIn ? "Open profile" : "Open login"}
          className="grid h-10 w-10 place-items-center rounded-full text-[#514943] transition-colors hover:bg-[#f4f1ee] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#80766f] dark:text-[#e6dfd6] dark:hover:bg-white/10"
        >
          <CircleUserRound size={23} strokeWidth={1.5} aria-hidden="true" />
        </Link>
        <ThemeToggleButton className="grid h-10 w-10 cursor-pointer place-items-center rounded-full text-[#514943] transition-colors hover:bg-[#f4f1ee] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#80766f] dark:text-[#e6dfd6] dark:hover:bg-white/10" />
      </div>
      <Hero onExploreClick={handleExploreArtworks} />

      <section
        ref={catalogueRef}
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
          galleryVisible={galleryVisible}
        />
        <div className="min-h-6 text-sm text-gray-600 dark:text-gray-400 lg:col-start-2 lg:row-start-2">
          {error && <p role="alert">Error: {error}</p>}
          <p role="status">
            {loading && showLoading ? "Loading artworks..." : ""}
          </p>
        </div>

        <div
          ref={artworkResultsRef}
          className="min-w-0 scroll-mt-6 lg:scroll-mt-24 lg:col-start-2 lg:row-start-3 lg:[&_.artwork-grid]:!mx-0"
          aria-busy={loading}
        >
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
