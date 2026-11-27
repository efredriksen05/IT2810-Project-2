import { CircleUserRound, Search, SlidersHorizontal } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";
import type { useCatalogueControls } from "../../hooks/catalogue/useCatalogueControls";
import ThemeToggleButton from "../common/ThemeToggleButton";

type CatalogueToolbarProps = Pick<
  ReturnType<typeof useCatalogueControls>,
  | "desktopFilterButtonRef"
  | "mobileFilterButtonRef"
  | "mobileSearchButtonRef"
  | "searchInput"
  | "setSearchInput"
  | "handleSubmit"
  | "isMobileSearchVisible"
  | "toggleMobileSearch"
> & {
  showFilters: boolean;
  onToggleFilters: () => void;
  totalCount: number;
  galleryVisible: boolean;
  paginationVisible: boolean;
};

// The sticky search bar on desktop, and the floating Filter and Search buttons
// on mobile
export default function CatalogueToolbar({
  desktopFilterButtonRef,
  mobileFilterButtonRef,
  mobileSearchButtonRef,
  searchInput,
  setSearchInput,
  handleSubmit,
  isMobileSearchVisible,
  toggleMobileSearch,
  showFilters,
  onToggleFilters,
  totalCount,
  galleryVisible,
  paginationVisible,
}: CatalogueToolbarProps) {
  const isLoggedIn = useAuthStore((state) => Boolean(state.token));
  return (
    <>
      <div
        id="catalogue-controls"
        tabIndex={-1}
        className="sticky top-0 z-30 col-span-full row-start-1 hidden min-h-16 flex-wrap items-center gap-3 border-y border-border-light bg-white/95 px-3 py-3 backdrop-blur dark:border-[#46413c] dark:bg-canvas-dark/95 lg:flex lg:gap-5 lg:px-4 lg:py-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-accent-dark"
      >
        <button
          type="button"
          ref={desktopFilterButtonRef}
          onClick={onToggleFilters}
          aria-expanded={showFilters}
          aria-controls="catalogue-filters"
          className="inline-flex cursor-pointer items-center gap-3 border-0 bg-transparent px-0 py-1 text-[0.95rem] text-accent-muted-light hover:text-foreground-light focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gray-700 dark:focus-visible:outline-accent-dark dark:text-[#c0b5aa] dark:hover:text-white lg:text-base"
        >
          <SlidersHorizontal size={19} strokeWidth={1.5} aria-hidden="true" />
          {showFilters ? "Hide filters" : "Show filters"}
        </button>

        <Link
          to={isLoggedIn ? "/profile" : "/login"}
          aria-label={isLoggedIn ? "Open profile" : "Open login"}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-accent-muted-light transition-colors hover:bg-surface-hover-light hover:text-foreground-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-accent-dark dark:text-[#c0b5aa] dark:hover:bg-white/10 dark:hover:text-white"
        >
          <CircleUserRound size={23} strokeWidth={1.5} aria-hidden="true" />
        </Link>
        <ThemeToggleButton className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full text-accent-muted-light transition-colors hover:bg-surface-hover-light hover:text-foreground-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-accent-dark dark:text-[#c0b5aa] dark:hover:bg-white/10 dark:hover:text-white" />

        <form
          role="search"
          onSubmit={handleSubmit}
          className="ml-auto flex min-w-0 flex-1 lg:max-w-108"
        >
          <label htmlFor="artwork-search" className="sr-only">
            Search artworks by title or artist
          </label>

          <input
            id="artwork-search"
            name="search"
            type="search"
            placeholder="Search by artist or artwork..."
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            className="min-w-0 flex-1 rounded-none border border-r-0 border-input-border-light bg-white px-2.5 py-2 text-sm text-foreground-light placeholder:text-gray-500 focus:border-focus-light focus:outline-2 focus:outline-gray-700 dark:focus:outline-accent-dark dark:border-input-border-dark dark:bg-surface-dark dark:text-foreground-dark dark:placeholder:text-gray-400 lg:px-3"
          />

          <button
            type="submit"
            className="grid shrink-0 cursor-pointer place-items-center border border-input-border-light bg-white px-3 text-foreground-secondary-light hover:bg-surface-hover-light focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-gray-700 dark:focus-visible:outline-accent-dark dark:border-input-border-dark dark:bg-surface-dark dark:text-accent-dark dark:hover:bg-surface-active-dark lg:px-4"
            aria-label="Search artworks"
          >
            <Search size={18} aria-hidden="true" />
          </button>
        </form>
        <p className="m-0 hidden shrink-0 whitespace-nowrap text-[0.95rem] text-accent-muted-light dark:text-foreground-muted-dark lg:block">
          {totalCount} {totalCount === 1 ? "result" : "results"}
        </p>
      </div>
      {/* Shown on mobile while the artworks are in view, and hidden near the
          pagination so it does not cover the page buttons */}
      <div
        className={`fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-md border border-border-light bg-white/95 p-2 shadow-lg backdrop-blur transition duration-200 dark:border-[#46413c] dark:bg-canvas-dark/95 lg:hidden ${galleryVisible && !paginationVisible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-24 opacity-0"}`}
      >
        <button
          type="button"
          ref={mobileFilterButtonRef}
          onClick={onToggleFilters}
          aria-expanded={showFilters}
          aria-controls="catalogue-filters"
          className="inline-flex min-h-12 cursor-pointer items-center gap-2 border-0 bg-white px-4 text-base text-accent-muted-light shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-light dark:bg-input-dark dark:text-[#c0b5aa]"
        >
          <SlidersHorizontal size={19} strokeWidth={1.5} aria-hidden="true" />
          Filter
        </button>
        <button
          type="button"
          ref={mobileSearchButtonRef}
          onClick={toggleMobileSearch}
          aria-expanded={isMobileSearchVisible}
          aria-label={isMobileSearchVisible ? "Close search" : "Open search"}
          className="grid min-h-12 min-w-12 cursor-pointer place-items-center border-0 bg-white text-foreground-light shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-light dark:bg-input-dark dark:text-foreground-dark"
        >
          <Search size={21} aria-hidden="true" />
        </button>
      </div>
      {isMobileSearchVisible && (
        <form
          role="search"
          onSubmit={handleSubmit}
          className="fixed bottom-24 left-4 right-4 z-40 flex border border-input-border-light bg-white p-2 shadow-lg dark:border-input-border-dark dark:bg-surface-dark lg:hidden"
        >
          <label htmlFor="mobile-artwork-search" className="sr-only">
            Search artworks by title or artist
          </label>
          <input
            id="mobile-artwork-search"
            name="mobile-search"
            type="search"
            placeholder="Search by artist or artwork..."
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            className="min-w-0 flex-1 border border-r-0 border-input-border-light px-3 py-2 text-sm text-foreground-light focus:outline-2 focus:outline-focus-light dark:border-input-border-dark dark:bg-surface-dark dark:text-foreground-dark dark:placeholder:text-gray-400"
          />
          <button
            type="submit"
            aria-label="Search artworks"
            className="grid cursor-pointer place-items-center border border-input-border-light bg-white px-4 text-foreground-secondary-light dark:border-input-border-dark dark:bg-surface-dark dark:text-accent-dark"
          >
            <Search size={18} aria-hidden="true" />
          </button>
        </form>
      )}
    </>
  );
}
