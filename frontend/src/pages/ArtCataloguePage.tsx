import { useEffect, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { CircleUserRound } from "lucide-react";

// Components
import ArtworkGrid from "../components/artwork/ArtworkGrid";
import Hero from "../components/catalogue/Hero";
import Pagination from "../components/common/Pagination";
import SkipLink from "../components/common/SkipLink";
import CatalogueControls from "../components/catalogue/CatalogueControls";
import ThemeToggleButton from "../components/common/ThemeToggleButton";

// Hooks
import { useArtworks } from "../hooks/artwork/useArtworks";
import { useDelayedLoading } from "../hooks/common/useDelayedLoading";
import { useElementVisibility } from "../hooks/common/useElementVisibility";
import { usePageTitle } from "../hooks/common/usePageTitle";
import { useCatalogueFilters } from "../hooks/catalogue/useCatalogueFilters";
import { useCatalogueScroll } from "../hooks/catalogue/useCatalogueScroll";
import { useCatalogueScrollRestoration } from "../hooks/catalogue/useCatalogueScrollRestoration";
import { readPage } from "../lib/catalogueSearchParams";

// Store
import { useAuthStore } from "../store/authStore";

// Constants
const PAGE_SIZE = 12;

export default function ArtCataloguePage() {
  // URL and pagination state
  const [searchParams] = useSearchParams();

  const location = useLocation();
  const navigate = useNavigate();

  const [page, setPage] = useState(() => readPage(searchParams, PAGE_SIZE));

  // Restore whether the filter panel was open when returning from an artwork.
  const showFilters = location.state?.showFilters === true;

  function handleToggleFilters() {
    navigate(`${location.pathname}${location.search}${location.hash}`, {
      replace: true,
      state: { ...location.state, showFilters: !showFilters },
    });
  }

  // Authentication
  const isLoggedIn = useAuthStore((state) => Boolean(state.token));

  // Catalogue filters
  const { filters, actions, updatePageInUrl } = useCatalogueFilters(setPage);

  // Tracks whether the artworks and the pagination are on screen, which
  // decides when the floating mobile buttons are shown
  const { elementRef: catalogueRef, isVisible: galleryVisible } =
    useElementVisibility<HTMLElement>({
      threshold: 0.01,
    });

  const { elementRef: paginationRef, isVisible: paginationVisible } =
    useElementVisibility<HTMLDivElement>({
      rootMargin: "0px 0px 96px 0px",
    });

  // Artwork data
  const { artworks, totalCount, loading, error } = useArtworks(
    page,
    PAGE_SIZE,
    filters,
  );

  // Loading and scrolling restoration
  const showLoading = useDelayedLoading(loading);
  useCatalogueScrollRestoration(loading);
  usePageTitle();
  const { requestPageScroll, handleExploreArtworks } = useCatalogueScroll(
    page,
    loading,
  );

  // Derived values
  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  // A link to a page past the end, for example after the results got fewer,
  // goes to the last page instead of showing an empty page
  const pastLastPage = !loading && totalPages > 0 && page > totalPages;
  if (pastLastPage) setPage(totalPages);

  // Corrects the page number in the address as well
  const pageInUrl = Number(searchParams.get("page"));
  useEffect(() => {
    if (!loading && totalPages > 0 && pageInUrl > totalPages) {
      updatePageInUrl(totalPages);
    }
  }, [loading, pageInUrl, totalPages, updatePageInUrl]);

  function handlePageChange(value: number) {
    requestPageScroll();
    setPage(value);
    updatePageInUrl(value);
  }

  return (
    <div>
      <SkipLink
        targetId="artwork-catalogue"
        label="Skip to the catalogue"
        onSkip={handleExploreArtworks}
      />
      <div
        id="catalogue-navbar"
        className="sticky top-0 z-40 flex h-14 items-center justify-end gap-2 border-b border-white/25 bg-white/55 px-4 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-canvas-dark/30 lg:hidden"
      >
        <Link
          to={isLoggedIn ? "/profile" : "/login"}
          aria-label={isLoggedIn ? "Open profile" : "Open login"}
          className="grid h-10 w-10 place-items-center rounded-full text-foreground-secondary-light transition-colors hover:bg-surface-hover-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-light dark:text-accent-dark dark:hover:bg-white/10"
        >
          <CircleUserRound size={23} strokeWidth={1.5} aria-hidden="true" />
        </Link>
        <ThemeToggleButton className="grid h-10 w-10 cursor-pointer place-items-center rounded-full text-foreground-secondary-light transition-colors hover:bg-surface-hover-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-light dark:text-accent-dark dark:hover:bg-white/10" />
      </div>
      <Hero onExploreClick={handleExploreArtworks} />

      {/* At least one screen tall (plus the top padding on desktop), so the
          footer stays below the fold with few results and the page does not
          jump while filtering */}
      <section
        ref={catalogueRef}
        id="artwork-catalogue"
        tabIndex={-1}
        className="mx-3 min-h-[110dvh] lg:min-h-[calc(110dvh+9rem)] scroll-mt-14 lg:mx-8 lg:grid lg:pt-36 lg:transition-[grid-template-columns,column-gap] lg:duration-300 lg:ease-out motion-reduce:lg:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-accent-dark"
        style={{
          gridTemplateColumns: showFilters
            ? "285px minmax(0, 1fr)"
            : "0px minmax(0, 1fr)",
          columnGap: showFilters ? "1.5rem" : "0rem",
        }}
        aria-label="Artworks"
      >
        <CatalogueControls
          filters={filters}
          actions={actions}
          totalCount={totalCount}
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
          className="min-w-0 scroll-mt-20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-accent-dark lg:scroll-mt-24 lg:col-start-2 lg:row-start-3 lg:[&>ul]:mx-0!"
          aria-busy={loading}
        >
          <h2 className="sr-only">Artworks</h2>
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
