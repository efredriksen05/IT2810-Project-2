import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type SubmitEvent,
} from "react";
import { CircleUserRound, Search, SlidersHorizontal } from "lucide-react";
import { Link } from "react-router-dom";
import {
  useArtworkFacets,
  type ArtworkFacetOption,
} from "../hooks/artwork/useArtworkFacets";
import { useThemeStore } from "../store/themeStore";
import { useAuthStore } from "../store/authStore";
import ThemeToggleButton from "./ThemeToggleButton";
import Select, { type Theme } from "react-select";
import "./CatalogueControls.css";
import type { ArtworkSort } from "../types/ArtworkSort";
import type { ArtworkPeriod } from "../types/ArtworkPeriod";

type CatalogueControlsProps = {
  search: string;
  onSearch: (value: string) => void;
  artists: string[];
  onArtistChange: (value: string[]) => void;
  countries: string[];
  onCountryChange: (value: string[]) => void;
  cultures: string[];
  onCultureChange: (value: string[]) => void;
  artPeriods: string[];
  onArtPeriodChange: (value: string[]) => void;
  sort: ArtworkSort | undefined;
  onSortChange: (value: ArtworkSort | undefined) => void;
  period: ArtworkPeriod | undefined;
  onPeriodChange: (value: ArtworkPeriod | undefined) => void;
  dateFrom: number | undefined;
  dateTo: number | undefined;
  onDateRangeChange: (from: number | undefined, to: number | undefined) => void;
  minYear: number;
  maxYear: number;
  totalCount: number;
  onReset: () => void;
  showFilters: boolean;
  onToggleFilters: () => void;
  paginationVisible: boolean;
  galleryVisible: boolean;
};

type FilterSection =
  "sort" | "artists" | "period" | "country" | "culture" | "artPeriod";

const sortOptions: {
  value: ArtworkSort | "";
  label: string;
}[] = [
  { value: "", label: "Default order" },
  { value: "TITLE_ASC", label: "Title: A-Z" },
  { value: "TITLE_DESC", label: "Title: Z-A" },
  { value: "ARTIST_ASC", label: "Artist: A-Z" },
  { value: "ARTIST_DESC", label: "Artist: Z-A" },
  { value: "YEAR_ASC", label: "Year: oldest first" },
  { value: "YEAR_DESC", label: "Year: newest first" },
];

const periodOptions: { value: ArtworkPeriod | ""; label: string }[] = [
  { value: "", label: "Any time" },
  { value: "BEFORE_1500", label: "Before 1500" },
  { value: "YEARS_1500_1799", label: "1500–1799" },
  { value: "CENTURY_19", label: "1800s" },
  { value: "CENTURY_20_PLUS", label: "1900 and later" },
];

function toFacetOptions(options: ArtworkFacetOption[]) {
  return options.map(({ value, count }) => ({
    value,
    label: `${value} (${count})`,
  }));
}

function selectedFacetOptions(values: string[], options: ArtworkFacetOption[]) {
  return values.map((value) => {
    const option = options.find((candidate) => candidate.value === value);
    return { value, label: option ? `${value} (${option.count})` : value };
  });
}

function selectTheme(theme: Theme, isDarkMode: boolean): Theme {
  return {
    ...theme,
    borderRadius: 2,
    colors: {
      ...theme.colors,
      primary: isDarkMode ? "#a99b8d" : "#80766f",
      primary25: isDarkMode ? "#3a3733" : "#f4f1ee",
      primary50: isDarkMode ? "#4a4540" : "#e8e3df",
      primary75: isDarkMode ? "#5b544d" : "#d8d0ca",
      neutral0: isDarkMode ? "#242321" : "#ffffff",
      neutral5: isDarkMode ? "#2a2927" : "#faf9f8",
      neutral10: isDarkMode ? "#35332f" : "#f2f2f2",
      neutral20: isDarkMode ? "#494540" : "#cccccc",
      neutral30: isDarkMode ? "#625c55" : "#b3b3b3",
      neutral40: isDarkMode ? "#8e857c" : "#999999",
      neutral50: isDarkMode ? "#aaa198" : "#808080",
      neutral60: isDarkMode ? "#c0b8af" : "#666666",
      neutral70: isDarkMode ? "#d5cec5" : "#4d4d4d",
      neutral80: isDarkMode ? "#eee9e2" : "#333333",
      neutral90: isDarkMode ? "#f7f4ef" : "#1a1a1a",
    },
  };
}

export default function CatalogueControls({
  search,
  onSearch,
  artists: selectedArtists,
  onArtistChange,
  countries: selectedCountries,
  onCountryChange,
  cultures: selectedCultures,
  onCultureChange,
  artPeriods: selectedArtPeriods,
  onArtPeriodChange,
  sort,
  onSortChange,
  period,
  onPeriodChange,
  dateFrom,
  dateTo,
  onDateRangeChange,
  minYear,
  maxYear,
  totalCount,
  onReset,
  showFilters,
  onToggleFilters,
  paginationVisible,
  galleryVisible,
}: CatalogueControlsProps) {
  const isDarkMode = useThemeStore((state) => state.isDarkMode);
  const isLoggedIn = useAuthStore((state) => Boolean(state.token));
  const [searchInput, setSearchInput] = useState(search);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [previousPaginationVisible, setPreviousPaginationVisible] =
    useState(paginationVisible);

  if (paginationVisible !== previousPaginationVisible) {
    setPreviousPaginationVisible(paginationVisible);

    if (paginationVisible) {
      setMobileSearchOpen(false);
    }
  }
  const [searchDismissedByPagination, setSearchDismissedByPagination] =
    useState(false);

  const [openSections, setOpenSections] = useState<Set<FilterSection>>(
    () => new Set(),
  );
  const [artistSearchInput, setArtistSearchInput] = useState("");
  const [artistSearch, setArtistSearch] = useState("");
  const [activeRangeThumb, setActiveRangeThumb] = useState<"from" | "to">("to");
  const [draftFrom, setDraftFrom] = useState(dateFrom ?? minYear);
  const [draftTo, setDraftTo] = useState(dateTo ?? maxYear);
  const [isMobileLayout, setIsMobileLayout] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 1023px)").matches,
  );
  const filterPanelRef = useRef<HTMLElement>(null);
  const desktopFilterButtonRef = useRef<HTMLButtonElement>(null);
  const mobileFilterButtonRef = useRef<HTMLButtonElement>(null);
  const mobileSearchButtonRef = useRef<HTMLButtonElement>(null);
  const previousShowFilters = useRef(showFilters);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 1023px)");
    const updateLayout = () => setIsMobileLayout(mediaQuery.matches);
    mediaQuery.addEventListener("change", updateLayout);
    return () => mediaQuery.removeEventListener("change", updateLayout);
  }, []);

  const rangeStart = draftFrom;
  const rangeEnd = draftTo;
  const rangeSpan = maxYear - minYear;
  const rangeStartPercent = ((rangeStart - minYear) / rangeSpan) * 100;
  const rangeEndPercent = ((rangeEnd - minYear) / rangeSpan) * 100;
  const hasUnappliedDateRange =
    rangeStart !== (dateFrom ?? minYear) || rangeEnd !== (dateTo ?? maxYear);

  function toggleSection(section: FilterSection) {
    setOpenSections((current) => {
      const next = new Set(current);
      if (next.has(section)) next.delete(section);
      else next.add(section);
      return next;
    });
  }

  const {
    options: facets,
    loading: facetsLoading,
    error: facetsError,
  } = useArtworkFacets(
    {
      search,
      artistSearch,
      artists: selectedArtists,
      countries: selectedCountries,
      cultures: selectedCultures,
      artPeriods: selectedArtPeriods,
      period,
      dateFrom,
      dateTo,
    },
    showFilters,
  );

  const availablePeriodValues = new Set(
    facets.periods.map(({ value }) => value),
  );
  const availablePeriodOptions = periodOptions
    .filter(
      (option) =>
        !option.value ||
        availablePeriodValues.has(option.value) ||
        option.value === period,
    )
    .map((option) => {
      const facet = facets.periods.find(({ value }) => value === option.value);
      return facet
        ? { ...option, label: `${option.label} (${facet.count})` }
        : option;
    });

  useEffect(() => {
    if (!showFilters) return;

    const timer = window.setTimeout(() => {
      setArtistSearch(artistSearchInput.trim());
    }, 300);

    return () => {
      window.clearTimeout(timer);
    };
  }, [artistSearchInput, showFilters]);

  useEffect(() => {
    const wasOpen = previousShowFilters.current;
    previousShowFilters.current = showFilters;
    if (showFilters && !wasOpen) {
      filterPanelRef.current
        ?.querySelector<HTMLElement>("button:not(:disabled)")
        ?.focus();
    } else if (!showFilters && wasOpen) {
      (isMobileLayout
        ? mobileFilterButtonRef.current
        : desktopFilterButtonRef.current
      )?.focus();
    }
  }, [isMobileLayout, showFilters]);

  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented) return;

      if (mobileSearchOpen) {
        setMobileSearchOpen(false);
        mobileSearchButtonRef.current?.focus();
      } else if (showFilters) {
        onToggleFilters();
      }
    }

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [mobileSearchOpen, onToggleFilters, showFilters]);

  function handleFilterPanelKeyDown(event: ReactKeyboardEvent<HTMLElement>) {
    if (event.key !== "Tab" || !showFilters || !isMobileLayout) return;

    const focusableElements =
      filterPanelRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
      );
    if (!focusableElements?.length) {
      event.preventDefault();
      return;
    }

    const first = focusableElements[0];
    const last = focusableElements[focusableElements.length - 1];
    if (
      event.shiftKey &&
      (document.activeElement === first ||
        !filterPanelRef.current?.contains(document.activeElement))
    ) {
      event.preventDefault();
      last.focus();
    } else if (
      !event.shiftKey &&
      (document.activeElement === last ||
        !filterPanelRef.current?.contains(document.activeElement))
    ) {
      event.preventDefault();
      first.focus();
    }
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    onSearch(searchInput);
    setMobileSearchOpen(false);
  }

  function handleReset() {
    setSearchInput("");
    setArtistSearchInput("");
    setArtistSearch("");
    setDraftFrom(minYear);
    setDraftTo(maxYear);
    onReset();
  }

  const isMobileSearchVisible =
    mobileSearchOpen &&
    !searchDismissedByPagination &&
    galleryVisible &&
    !paginationVisible;

  // AI was primary used here to get the styling we wanted for the filter options.
  return (
    <div className="contents">
      <div
        id="catalogue-controls"
        tabIndex={-1}
        className="sticky top-0 z-30 col-span-full row-start-1 hidden min-h-16 flex-wrap items-center gap-3 border-y border-[#dedbd8] bg-white/95 px-3 py-3 backdrop-blur dark:border-[#46413c] dark:bg-[#1d1c1a]/90 lg:flex lg:gap-5 lg:px-4 lg:py-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-[#e6dfd6]"
      >
        <button
          type="button"
          ref={desktopFilterButtonRef}
          onClick={onToggleFilters}
          aria-expanded={showFilters}
          aria-controls="catalogue-filters"
          className="inline-flex cursor-pointer items-center gap-3 border-0 bg-transparent px-0 py-1 text-[0.95rem] text-[#80766f] hover:text-[#292624] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gray-700 dark:focus-visible:outline-[#e6dfd6] dark:text-[#c0b5aa] dark:hover:text-white lg:text-base"
        >
          <SlidersHorizontal size={19} strokeWidth={1.5} aria-hidden="true" />
          {showFilters ? "Hide filters" : "Show filters"}
        </button>

        <Link
          to={isLoggedIn ? "/profile" : "/login"}
          aria-label={isLoggedIn ? "Open profile" : "Open login"}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-[#80766f] transition-colors hover:bg-[#f4f1ee] hover:text-[#292624] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-[#e6dfd6] dark:text-[#c0b5aa] dark:hover:bg-white/10 dark:hover:text-white"
        >
          <CircleUserRound size={23} strokeWidth={1.5} aria-hidden="true" />
        </Link>
        <ThemeToggleButton className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full text-[#80766f] transition-colors hover:bg-[#f4f1ee] hover:text-[#292624] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-[#e6dfd6] dark:text-[#c0b5aa] dark:hover:bg-white/10 dark:hover:text-white" />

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
            className="min-w-0 flex-1 rounded-none border border-r-0 border-[#d7d3d0] bg-white px-2.5 py-2 text-sm text-[#292624] placeholder:text-gray-500 focus:border-[#80766f] focus:outline-2 focus:outline-gray-700 dark:focus:outline-[#e6dfd6] dark:border-[#504b46] dark:bg-[#242321] dark:text-[#f3f0ea] dark:placeholder:text-gray-400 lg:px-3"
          />

          <button
            type="submit"
            className="grid shrink-0 cursor-pointer place-items-center border border-[#d7d3d0] bg-white px-3 text-[#514943] hover:bg-[#f4f1ee] focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-gray-700 dark:focus-visible:outline-[#e6dfd6] dark:border-[#504b46] dark:bg-[#242321] dark:text-[#e6dfd6] dark:hover:bg-[#35322e] lg:px-4"
            aria-label="Search artworks"
          >
            <Search size={18} aria-hidden="true" />
          </button>
        </form>
        <p className="m-0 hidden shrink-0 whitespace-nowrap text-[0.95rem] text-[#80766f] dark:text-[#b6aaa0] lg:block">
          {totalCount} {totalCount === 1 ? "result" : "results"}
        </p>
      </div>
      <div
        className={`fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-md border border-[#dedbd8] bg-white/95 p-2 shadow-lg backdrop-blur transition duration-200 dark:border-[#46413c] dark:bg-[#1d1c1a]/95 lg:hidden ${galleryVisible && !paginationVisible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-24 opacity-0"}`}
      >
        <button
          type="button"
          ref={mobileFilterButtonRef}
          onClick={onToggleFilters}
          aria-expanded={showFilters}
          aria-controls="catalogue-filters"
          className="inline-flex min-h-12 cursor-pointer items-center gap-2 border-0 bg-white px-4 text-base text-[#80766f] shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#80766f] dark:bg-[#292724] dark:text-[#c0b5aa]"
        >
          <SlidersHorizontal size={19} strokeWidth={1.5} aria-hidden="true" />
          Filter
        </button>
        <button
          type="button"
          ref={mobileSearchButtonRef}
          onClick={() => {
            setMobileSearchOpen(!isMobileSearchVisible);
            setSearchDismissedByPagination(false);
          }}
          aria-expanded={isMobileSearchVisible}
          aria-label={isMobileSearchVisible ? "Close search" : "Open search"}
          className="grid min-h-12 min-w-12 cursor-pointer place-items-center border-0 bg-white text-[#292624] shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#80766f] dark:bg-[#292724] dark:text-[#f3f0ea]"
        >
          <Search size={21} aria-hidden="true" />
        </button>
      </div>
      {mobileSearchOpen && galleryVisible && !paginationVisible && (
        <form
          role="search"
          onSubmit={handleSubmit}
          className="fixed bottom-24 left-4 right-4 z-40 flex border border-[#d7d3d0] bg-white p-2 shadow-lg dark:border-[#504b46] dark:bg-[#242321] lg:hidden"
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
            className="min-w-0 flex-1 border border-r-0 border-[#d7d3d0] px-3 py-2 text-sm text-[#292624] focus:outline-2 focus:outline-[#80766f] dark:border-[#504b46] dark:bg-[#242321] dark:text-[#f3f0ea] dark:placeholder:text-gray-400"
          />
          <button
            type="submit"
            aria-label="Search artworks"
            className="grid cursor-pointer place-items-center border border-[#d7d3d0] bg-white px-4 text-[#514943] dark:border-[#504b46] dark:bg-[#242321] dark:text-[#e6dfd6]"
          >
            <Search size={18} aria-hidden="true" />
          </button>
        </form>
      )}
      <button
        className={`fixed inset-0 z-50 block h-full w-full border-0 bg-black/40 lg:hidden ${showFilters ? "opacity-100" : "pointer-events-none opacity-0"}`}
        onClick={onToggleFilters}
        aria-label="Close filters"
        aria-hidden={!showFilters}
        tabIndex={-1}
      />
      <aside
        ref={filterPanelRef}
        id="catalogue-filters"
        role={showFilters && isMobileLayout ? "dialog" : undefined}
        aria-modal={showFilters && isMobileLayout ? true : undefined}
        onKeyDown={handleFilterPanelKeyDown}
        aria-hidden={!showFilters}
        inert={!showFilters}
        // Made with AI help.
        className={`fixed inset-y-0 left-0 z-51 flex w-[min(88vw,25rem)] flex-col overflow-y-auto border-r border-[#d8d4d1] bg-white px-5 pt-6 shadow-[8px_0_30px_r] transition-none dark:border-[#45413c] dark:bg-[#1d1c1a] lg:sticky lg:top-20 lg:col-start-1 lg:row-start-2 lg:row-span-3 lg:z-auto lg:max-h-[calc(100dvh-5rem)] lg:w-auto lg:min-w-0 lg:self-start lg:border-r lg:px-0 lg:pb-6 lg:pt-0 lg:pr-4 lg:shadow-none lg:overflow-x-hidden lg:transition-[transform,opacity] lg:duration-300 lg:ease-out motion-reduce:lg:transition-none scroll-mt-4 ${showFilters ? "translate-x-0 opacity-100 lg:pointer-events-auto" : "-translate-x-full pointer-events-none opacity-0 lg:-translate-x-2 lg:pointer-events-none lg:opacity-0"}`}
        aria-label="Artwork filters"
      >
        <div className="flex-1 lg:min-h-0 lg:overflow-y-auto">
          <section className="border-b border-[#dedbd8] dark:border-[#45413c]">
            <button
              type="button"
              className="flex w-full cursor-pointer items-center justify-between border-0 bg-transparent py-4 pr-4 text-left font-sans text-sm uppercase tracking-[0.16em] text-[#282523] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#80766f] dark:text-[#eee9e2]"
              aria-expanded={openSections.has("sort")}
              onClick={() => toggleSection("sort")}
            >
              <span>Sort</span>
              <span
                className={`h-2 w-2 border-b-[1.5px] border-r-[1.5px] border-current transition-transform ${openSections.has("sort") ? "-translate-y-0.5 rotate-225" : "-translate-y-0.5 rotate-45"}`}
                aria-hidden="true"
              />
            </button>
            {openSections.has("sort") && (
              <div className="grid gap-2 pb-4 pt-0.5">
                <label
                  htmlFor="artwork-sort"
                  className="text-xs text-[#80766f] dark:text-[#b6aaa0]"
                >
                  Sort by
                </label>
                <Select
                  inputId="artwork-sort"
                  instanceId="artwork-sort"
                  className="w-full text-sm"
                  options={sortOptions}
                  value={sortOptions.find(
                    (option) => option.value === (sort ?? ""),
                  )}
                  onChange={(option) =>
                    onSortChange(option?.value || undefined)
                  }
                  isSearchable={false}
                  theme={(theme) => selectTheme(theme, isDarkMode)}
                />
              </div>
            )}
          </section>

          <section className="border-b border-[#dedbd8] dark:border-[#45413c]">
            <button
              type="button"
              className="flex w-full cursor-pointer items-center justify-between border-0 bg-transparent py-4 pr-4 text-left font-sans text-sm uppercase tracking-[0.16em] text-[#282523] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#80766f] dark:text-[#eee9e2]"
              aria-expanded={openSections.has("culture")}
              onClick={() => toggleSection("culture")}
            >
              <span>Culture</span>
              <span
                className={`h-2 w-2 border-b-[1.5px] border-r-[1.5px] border-current transition-transform ${openSections.has("culture") ? "-translate-y-0.5 rotate-225" : "-translate-y-0.5 rotate-45"}`}
                aria-hidden="true"
              />
            </button>
            {openSections.has("culture") && (
              <div className="grid gap-2 pb-4 pt-0.5">
                <label
                  htmlFor="culture-filter"
                  className="text-xs text-[#80766f] dark:text-[#b6aaa0]"
                >
                  Culture
                </label>
                <Select
                  inputId="culture-filter"
                  instanceId="culture-filter"
                  className="w-full text-sm"
                  options={toFacetOptions(facets.cultures)}
                  value={selectedFacetOptions(
                    selectedCultures,
                    facets.cultures,
                  )}
                  onChange={(options) =>
                    onCultureChange(options.map((option) => option.value))
                  }
                  isMulti
                  isClearable
                  isLoading={facetsLoading}
                  isDisabled={facetsLoading}
                  placeholder="Search or select a culture..."
                  loadingMessage={() => "Updating available cultures..."}
                  noOptionsMessage={() =>
                    facetsLoading
                      ? "Updating available cultures..."
                      : "No cultures with matching artworks"
                  }
                  styles={{ menu: (base) => ({ ...base, zIndex: 10 }) }}
                  theme={(theme) => selectTheme(theme, isDarkMode)}
                />
                {facetsError && (
                  <p role="alert" className="mt-2 text-sm text-red-700">
                    Could not load filter options: {facetsError}
                  </p>
                )}
              </div>
            )}
          </section>

          <section className="border-b border-[#dedbd8] dark:border-[#45413c]">
            <button
              type="button"
              className="flex w-full cursor-pointer items-center justify-between border-0 bg-transparent py-4 pr-4 text-left font-sans text-sm uppercase tracking-[0.16em] text-[#282523] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#80766f] dark:text-[#eee9e2]"
              aria-expanded={openSections.has("artPeriod")}
              onClick={() => toggleSection("artPeriod")}
            >
              <span>Art periods</span>
              <span
                className={`h-2 w-2 border-b-[1.5px] border-r-[1.5px] border-current transition-transform ${openSections.has("artPeriod") ? "-translate-y-0.5 rotate-225" : "-translate-y-0.5 rotate-45"}`}
                aria-hidden="true"
              />
            </button>
            {openSections.has("artPeriod") && (
              <div className="grid gap-2 pb-4 pt-0.5">
                <label
                  htmlFor="art-period-filter"
                  className="text-xs text-[#80766f] dark:text-[#b6aaa0]"
                >
                  Art period
                </label>
                <Select
                  inputId="art-period-filter"
                  instanceId="art-period-filter"
                  className="w-full text-sm"
                  options={toFacetOptions(facets.artPeriods)}
                  value={selectedFacetOptions(
                    selectedArtPeriods,
                    facets.artPeriods,
                  )}
                  onChange={(options) =>
                    onArtPeriodChange(options.map((option) => option.value))
                  }
                  isMulti
                  isClearable
                  isLoading={facetsLoading}
                  isDisabled={facetsLoading}
                  placeholder="Search or select an art period..."
                  loadingMessage={() => "Updating available art periods..."}
                  noOptionsMessage={() =>
                    facetsLoading
                      ? "Updating available art periods..."
                      : "No art periods with matching artworks"
                  }
                  styles={{ menu: (base) => ({ ...base, zIndex: 10 }) }}
                  theme={(theme) => selectTheme(theme, isDarkMode)}
                />
                {facetsError && (
                  <p role="alert" className="mt-2 text-sm text-red-700">
                    Could not load filter options: {facetsError}
                  </p>
                )}
              </div>
            )}
          </section>

          <section className="border-b border-[#dedbd8] dark:border-[#45413c]">
            <button
              type="button"
              className="flex w-full cursor-pointer items-center justify-between border-0 bg-transparent py-4 pr-4 text-left font-sans text-sm uppercase tracking-[0.16em] text-[#282523] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#80766f] dark:text-[#eee9e2]"
              aria-expanded={openSections.has("country")}
              onClick={() => toggleSection("country")}
            >
              <span>Around the world</span>
              <span
                className={`h-2 w-2 border-b-[1.5px] border-r-[1.5px] border-current transition-transform ${openSections.has("country") ? "-translate-y-0.5 rotate-225" : "-translate-y-0.5 rotate-45"}`}
                aria-hidden="true"
              />
            </button>
            {openSections.has("country") && (
              <div className="grid gap-2 pb-4 pt-0.5">
                <label
                  htmlFor="country-filter"
                  className="text-xs text-[#80766f] dark:text-[#b6aaa0]"
                >
                  Country
                </label>
                <Select
                  inputId="country-filter"
                  instanceId="country-filter"
                  className="w-full text-sm"
                  options={toFacetOptions(facets.countries)}
                  value={selectedFacetOptions(
                    selectedCountries,
                    facets.countries,
                  )}
                  onChange={(options) =>
                    onCountryChange(options.map((option) => option.value))
                  }
                  isMulti
                  isClearable
                  isLoading={facetsLoading}
                  isDisabled={facetsLoading}
                  placeholder="Search or select a country..."
                  loadingMessage={() => "Updating available countries..."}
                  noOptionsMessage={() =>
                    facetsLoading
                      ? "Updating available countries..."
                      : "No countries with matching artworks"
                  }
                  styles={{ menu: (base) => ({ ...base, zIndex: 10 }) }}
                  theme={(theme) => selectTheme(theme, isDarkMode)}
                />
                {facetsError && (
                  <p role="alert" className="mt-2 text-sm text-red-700">
                    Could not load filter options: {facetsError}
                  </p>
                )}
              </div>
            )}
          </section>

          <section className="border-b border-[#dedbd8] dark:border-[#45413c]">
            <button
              type="button"
              className="flex w-full cursor-pointer items-center justify-between border-0 bg-transparent py-4 pr-4 text-left font-sans text-sm uppercase tracking-[0.16em] text-[#282523] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#80766f] dark:text-[#eee9e2]"
              aria-expanded={openSections.has("period")}
              onClick={() => toggleSection("period")}
            >
              <span>Time travel</span>
              <span
                className={`h-2 w-2 border-b-[1.5px] border-r-[1.5px] border-current transition-transform ${openSections.has("period") ? "-translate-y-0.5 rotate-225" : "-translate-y-0.5 rotate-45"}`}
                aria-hidden="true"
              />
            </button>
            {openSections.has("period") && (
              <div className="grid gap-2 pb-4 pt-0.5">
                <label
                  htmlFor="artwork-period"
                  className="text-xs text-[#80766f] dark:text-[#b6aaa0]"
                >
                  Made in
                </label>
                <Select
                  inputId="artwork-period"
                  instanceId="artwork-period"
                  className="w-full text-sm"
                  options={availablePeriodOptions}
                  value={
                    availablePeriodOptions.find(
                      (option) => option.value === (period ?? ""),
                    ) ??
                    periodOptions.find(
                      (option) => option.value === (period ?? ""),
                    )
                  }
                  onChange={(option) =>
                    onPeriodChange(option?.value || undefined)
                  }
                  isSearchable={false}
                  isDisabled={facetsLoading}
                  styles={{
                    menu: (base) => ({ ...base, zIndex: 10 }),
                  }}
                  theme={(theme) => selectTheme(theme, isDarkMode)}
                />
                <div className="mt-3 border-t border-[#eeeae7] pt-3 dark:border-[#45413c]">
                  <p className="mb-2 text-xs text-[#80766f] dark:text-[#b6aaa0]">
                    Or choose an exact range
                  </p>
                  <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
                    <label className="grid min-w-0 gap-1.5 text-xs text-[#514943] dark:text-[#d3ccc3]">
                      <span className="flex items-center justify-between gap-2">
                        <span>From</span>
                        <input
                          type="number"
                          inputMode="numeric"
                          aria-label="From year"
                          min={minYear}
                          max={draftTo}
                          value={draftFrom}
                          onChange={(event) => {
                            const value = event.currentTarget.valueAsNumber;
                            if (!Number.isFinite(value)) return;
                            const from = Math.max(
                              minYear,
                              Math.min(value, draftTo),
                            );
                            setDraftFrom(from);
                          }}
                          className="w-24 border border-[#d7d3d0] px-2 py-1.5 text-right text-sm text-[#292624] focus:outline-2 focus:outline-gray-700 dark:focus:outline-[#e6dfd6] dark:border-[#504b46] dark:bg-[#242321] dark:text-[#f3f0ea]"
                        />
                      </span>
                    </label>
                    <label className="grid min-w-0 gap-1.5 text-xs text-[#514943] dark:text-[#d3ccc3]">
                      <span className="flex items-center justify-between gap-2">
                        <span>To</span>
                        <input
                          type="number"
                          inputMode="numeric"
                          aria-label="To year"
                          min={draftFrom}
                          max={maxYear}
                          value={draftTo}
                          onChange={(event) => {
                            const value = event.currentTarget.valueAsNumber;
                            if (!Number.isFinite(value)) return;
                            const to = Math.min(
                              maxYear,
                              Math.max(value, draftFrom),
                            );
                            setDraftTo(to);
                          }}
                          className="w-24 border border-[#d7d3d0] px-2 py-1.5 text-right text-sm text-[#292624] focus:outline-2 focus:outline-gray-700 dark:focus:outline-[#e6dfd6] dark:border-[#504b46] dark:bg-[#242321] dark:text-[#f3f0ea]"
                        />
                      </span>
                    </label>
                  </div>
                  <div
                    className="year-range mt-4"
                    aria-label="Select an artwork date range"
                  >
                    <div className="year-range__track" aria-hidden="true">
                      <span
                        className="year-range__selected"
                        style={{
                          left: `${rangeStartPercent}%`,
                          width: `${rangeEndPercent - rangeStartPercent}%`,
                        }}
                      />
                    </div>
                    <input
                      type="range"
                      aria-label="From year slider"
                      min={minYear}
                      max={maxYear}
                      step={1}
                      value={rangeStart}
                      onFocus={() => setActiveRangeThumb("from")}
                      onPointerDown={() => setActiveRangeThumb("from")}
                      onChange={(event) => {
                        const from = Math.min(
                          Number(event.currentTarget.value),
                          rangeEnd,
                        );
                        setDraftFrom(from);
                      }}
                      className={`year-range__input ${activeRangeThumb === "from" ? "year-range__input--active" : ""}`}
                    />
                    <input
                      type="range"
                      aria-label="To year slider"
                      min={minYear}
                      max={maxYear}
                      step={1}
                      value={rangeEnd}
                      onFocus={() => setActiveRangeThumb("to")}
                      onPointerDown={() => setActiveRangeThumb("to")}
                      onChange={(event) => {
                        const to = Math.max(
                          Number(event.currentTarget.value),
                          rangeStart,
                        );
                        setDraftTo(to);
                      }}
                      className={`year-range__input ${activeRangeThumb === "to" ? "year-range__input--active" : ""}`}
                    />
                  </div>
                  {hasUnappliedDateRange && (
                    <button
                      type="button"
                      onClick={() =>
                        onDateRangeChange(
                          rangeStart <= minYear ? undefined : rangeStart,
                          rangeEnd >= maxYear ? undefined : rangeEnd,
                        )
                      }
                      className="mt-3 w-full cursor-pointer border border-[#80766f] bg-[#80766f] px-3 py-2.5 text-sm text-white hover:bg-[#6f655f] dark:border-[#a99b8d] dark:bg-[#74685c] dark:hover:bg-[#847769] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-[#e6dfd6]"
                    >
                      Apply date range
                    </button>
                  )}
                  {(dateFrom !== undefined ||
                    dateTo !== undefined ||
                    hasUnappliedDateRange) && (
                    <button
                      type="button"
                      onClick={() => {
                        setDraftFrom(minYear);
                        setDraftTo(maxYear);
                        onDateRangeChange(undefined, undefined);
                      }}
                      className="mt-2 cursor-pointer border-0 bg-transparent p-0 text-xs text-[#80766f] underline underline-offset-2 hover:text-[#292624] dark:text-[#c0b5aa] dark:hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-[#e6dfd6]"
                    >
                      Clear date range
                    </button>
                  )}
                </div>
              </div>
            )}
          </section>

          <section className="border-b border-[#dedbd8] dark:border-[#45413c]">
            <button
              type="button"
              className="flex w-full cursor-pointer items-center justify-between border-0 bg-transparent py-4 pr-4 text-left font-sans text-sm uppercase tracking-[0.16em] text-[#282523] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#80766f] dark:text-[#eee9e2]"
              aria-expanded={openSections.has("artists")}
              onClick={() => toggleSection("artists")}
            >
              <span>Artists</span>
              <span
                className={`h-2 w-2 border-b-[1.5px] border-r-[1.5px] border-current transition-transform ${openSections.has("artists") ? "-translate-y-0.5 rotate-225" : "-translate-y-0.5 rotate-45"}`}
                aria-hidden="true"
              />
            </button>
            {openSections.has("artists") && (
              <div className="grid gap-2 pb-4 pt-0.5">
                <label
                  htmlFor="artist-filter"
                  className="text-xs text-[#80766f] dark:text-[#b6aaa0]"
                >
                  Artist
                </label>
                <Select
                  inputId="artist-filter"
                  instanceId="artist-filter"
                  menuPlacement="auto"
                  menuPosition={isMobileLayout ? "absolute" : "fixed"}
                  menuPortalTarget={isMobileLayout ? undefined : document.body}
                  styles={{ menuPortal: (base) => ({ ...base, zIndex: 52 }) }}
                  className="w-full text-sm"
                  theme={(theme) => selectTheme(theme, isDarkMode)}
                  options={toFacetOptions(facets.artists)}
                  value={selectedFacetOptions(selectedArtists, facets.artists)}
                  onChange={(options) =>
                    onArtistChange(options.map((option) => option.value))
                  }
                  inputValue={artistSearchInput}
                  onInputChange={(value) => setArtistSearchInput(value)}
                  isMulti
                  isClearable
                  isLoading={facetsLoading}
                  isDisabled={facetsLoading}
                  filterOption={null}
                  placeholder="Search or select an artist..."
                  loadingMessage={() => "Updating available artists..."}
                  noOptionsMessage={() =>
                    facetsLoading
                      ? "Updating available artists..."
                      : "No artists with matching artworks"
                  }
                />

                {facetsError && (
                  <p role="alert" className="mt-2 text-sm text-red-700">
                    Could not load filter options: {facetsError}
                  </p>
                )}
              </div>
            )}
          </section>
        </div>

        <div className="sticky bottom-0 -mx-5 mt-auto flex gap-3 border-t border-[#dedbd8] bg-white px-5 py-3 pb-[max-] dark:border-[#45413c] dark:bg-[#1d1c1a] lg:sticky lg:bottom-0 lg:mx-0 lg:justify-between lg:border-0 lg:bg-white lg:px-0 lg:pb-2 lg:pt-4 dark:lg:bg-[#1d1c1a]">
          <button
            type="button"
            onClick={handleReset}
            className="flex-1 cursor-pointer border border-[#80766f] bg-transparent px-3 py-3 text-sm text-[#514943] hover:bg-[#f4f1ee] dark:border-[#8e857c] dark:text-[#e6dfd6] dark:hover:bg-[#302e2a] lg:flex-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-[#e6dfd6]"
          >
            Clear all
          </button>
          <button
            type="button"
            onClick={onToggleFilters}
            className="flex-1 cursor-pointer border border-[#80766f] bg-[#80766f] px-3 py-3 text-sm text-white hover:bg-[#6f655f] lg:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-[#e6dfd6]"
          >
            Close filters
          </button>
        </div>
      </aside>
    </div>
  );
}
