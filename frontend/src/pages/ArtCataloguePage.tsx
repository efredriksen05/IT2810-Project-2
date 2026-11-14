import { useState, useEffect, useRef } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { CircleUserRound } from "lucide-react";

// Components
import ArtworkGrid from "../components/artwork/ArtworkGrid";
import Hero from "../components/Hero";
import Pagination from "../components/Pagination";
import CatalogueControls from "../components/catalogue/CatalogueControls";
import ThemeToggleButton from "../components/ThemeToggleButton";

// Hooks
import { useArtworkYearBounds } from "../hooks/artwork/useArtworkYearBounds";
import { useArtworks } from "../hooks/artwork/useArtworks";
import { useDelayedLoading } from "../hooks/common/useDelayedLoading";
import { useElementVisibility } from "../hooks/common/useElementVisibility";
import { useCatalogueFilters } from "../hooks/catalogue/useCatalogueFilters";
import { useCatalogueScrollRestoration } from "../hooks/catalogue/useCatalogueScrollRestoration";

// Store
import { useAuthStore } from "../store/authStore";

// Constants
const PAGE_SIZE = 12;

export default function ArtCataloguePage() {
  // URL and pagination state
  const [searchParams] = useSearchParams();

  const location = useLocation();
  const navigate = useNavigate();

  const [page, setPage] = useState(() =>
    Math.max(1, Number(searchParams.get("page")) || 1),
  );

  // Restore whether the filter panel was open when returning from an artwork.
  const showFilters = location.state?.showFilters === true;

  function handleToggleFilters() {
    navigate(`${location.pathname}${location.search}${location.hash}`, {
      replace: true,
      state: { ...location.state, showFilters: !showFilters },
    });
  }

  // Refs
  const shouldScrollToPageRef = useRef(false);

  // Authentication
  const isLoggedIn = useAuthStore((state) => Boolean(state.token));

  // Catalogue filters
  const {
    search,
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

    artists,
    countries,
    cultures,
    artPeriods,
    sort,
    period,
    dateFrom,
    dateTo,
  } = useCatalogueFilters(setPage);

  // Element visiility
  const { elementRef: catalogueRef, isVisible: galleryVisible } =
    useElementVisibility<HTMLElement>({
      threshold: 0.01,
    });

  const { elementRef: paginationRef, isVisible: paginationVisible } =
    useElementVisibility<HTMLDivElement>({
      rootMargin: "0px 0px 96px 0px",
    });

  const {
    bounds: yearBounds,
    loading: yearBoundsLoading,
    error: yearBoundsError,
  } = useArtworkYearBounds();

  // Artwork data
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

  // Loading and scrolling restoration
  const showLoading = useDelayedLoading(loading);
  useCatalogueScrollRestoration(loading);

  // Dervived values
  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  // Align the catalogue content with the viewport after loading. Measure from
  // the section so sticky toolbar positioning cannot affect the destination.
  useEffect(() => {
    if (!shouldScrollToPageRef.current || loading) return;

    const frame = window.requestAnimationFrame(() => {
      const catalogue = document.getElementById("artwork-catalogue");
      if (!catalogue) return;

      shouldScrollToPageRef.current = false;
      catalogue.focus({ preventScroll: true });
      const desktop = window.matchMedia("(min-width: 1024px)").matches;
      const paddingTop =
        Number.parseFloat(window.getComputedStyle(catalogue).paddingTop) || 0;
      const navbarHeight = desktop
        ? 0
        : (document.getElementById("catalogue-navbar")?.offsetHeight ?? 0);
      const top =
        window.scrollY +
        catalogue.getBoundingClientRect().top +
        paddingTop -
        navbarHeight;
      window.scrollTo({
        top,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
      });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [page, loading]);

  // Handlers
  function handleExploreArtworks() {
    const targetId = window.matchMedia("(min-width: 1024px)").matches
      ? "catalogue-controls"
      : "artwork-catalogue";
    const target = document.getElementById(targetId);
    if (!target) return;

    target.focus({ preventScroll: true });
    target.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
      block: "start",
    });
  }

  function handlePageChange(value: number) {
    shouldScrollToPageRef.current = true;
    setPage(value);
    updateQuery({ page: value === 1 ? undefined : String(value) });
  }

  return (
    <div>
      <div
        id="catalogue-navbar"
        className="sticky top-0 z-40 flex h-14 items-center justify-end gap-2 border-b border-white/25 bg-white/55 px-4 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-[#171615]/30 lg:hidden"
      >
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
        tabIndex={-1}
        className="mx-3 scroll-mt-14 lg:mx-8 lg:grid lg:pt-36 lg:transition-[grid-template-columns,column-gap] lg:duration-300 lg:ease-out motion-reduce:lg:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-[#e6dfd6]"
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
          minYear={yearBounds?.minYear ?? 0}
          maxYear={yearBounds?.maxYear ?? 0}
          dateRangeAvailable={yearBounds !== null}
          dateRangeLoading={yearBoundsLoading}
          dateRangeError={yearBoundsError}
          totalCount={totalCount}
          onReset={handleReset}
          showFilters={showFilters}
          onToggleFilters={handleToggleFilters}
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
          tabIndex={-1}
          role="region"
          aria-label="Catalogue results"
          className="min-w-0 scroll-mt-20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-[#e6dfd6] lg:scroll-mt-24 lg:col-start-2 lg:row-start-3 lg:[&>ul]:mx-0!"
          aria-busy={loading}
        >
          {!error && artworks.length > 0 && (
            <ArtworkGrid artworks={artworks} showFilters={showFilters} />
          )}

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
    </div>
  );
}
