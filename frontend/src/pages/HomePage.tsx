import { useState, useEffect, useRef } from "react";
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
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [artist, setArtist] = useState("");
  const [country, setCountry] = useState("");
  const [sort, setSort] = useState<ArtworkSort | undefined>(undefined);
  const [period, setPeriod] = useState<ArtworkPeriod | undefined>(undefined);
  const [dateFrom, setDateFrom] = useState<number | undefined>(undefined);
  const [dateTo, setDateTo] = useState<number | undefined>(undefined);
  const [showLoading, setShowLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [paginationVisible, setPaginationVisible] = useState(false);
  const paginationRef = useRef<HTMLDivElement>(null);

  const { artworks, totalCount, loading, error } = useArtworks(
    page,
    PAGE_SIZE,
    search,
    artist,
    country,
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

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);
  function handleSearch(value: string) {
    setShowLoading(false);
    setSearch(value.trim());
    setPage(1);
  }

  function handleArtistChange(value: string) {
    setShowLoading(false);
    setArtist(value);
    setPage(1);
  }

  function handleCountryChange(value: string) {
    setShowLoading(false);
    setCountry(value);
    setPage(1);
  }

  function handleSortChange(value: ArtworkSort | undefined) {
    setShowLoading(false);
    setSort(value);
    setPage(1);
  }

  function handlePeriodChange(value: ArtworkPeriod | undefined) {
    setShowLoading(false);
    setPeriod(value);
    setDateFrom(undefined);
    setDateTo(undefined);
    setPage(1);
  }

  function handleDateRangeChange(from: number | undefined, to: number | undefined) {
    setShowLoading(false);
    setDateFrom(from);
    setDateTo(to);
    setPeriod(undefined);
    setPage(1);
  }

  function handlePageChange(value: number) {
    setShowLoading(false);
    setPage(value);
  }

  function handleReset() {
    setShowLoading(false);
    setSearch("");
    setArtist("");
    setCountry("");
    setSort(undefined);
    setPeriod(undefined);
    setDateFrom(undefined);
    setDateTo(undefined);
    setPage(1);
  }

  return (
    <main>
      <Hero />

      <section
        className={`mx-3 lg:mx-8${showFilters ? " lg:grid lg:grid-cols-[minmax(230px,285px)_minmax(0,1fr)] lg:gap-x-6" : ""}`}
        aria-label="Artworks"
      >
        <CatalogueControls
          onSearch={handleSearch}
          artist={artist}
          onArtistChange={handleArtistChange}
          country={country}
          onCountryChange={handleCountryChange}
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
        <div className="min-h-6 text-sm text-gray-600 lg:col-start-2 lg:row-start-2">
          {error && <p role="alert">Error: {error}</p>}
          <p role="status">{loading && showLoading ? "Loading artworks..." : ""}</p>
        </div>

        <div className="min-w-0 lg:col-start-2 lg:row-start-3 lg:[&_.artwork-grid]:!mx-0" aria-busy={loading}>
          {!error && artworks.length > 0 && <ArtworkGrid artworks={artworks} />}

          {!loading && !error && artworks.length === 0 && (
            <p className="my-8 text-gray-600">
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
