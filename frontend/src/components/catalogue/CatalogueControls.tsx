import CatalogueToolbar from "./CatalogueToolbar";
import { useCatalogueControls } from "../../hooks/catalogue/useCatalogueControls";
import { useCatalogueDateRange } from "../../hooks/catalogue/useCatalogueDateRange";
import FilterSection from "./FilterSection";
import FacetFilter from "./FacetFilter";
import DateRangeFilter from "./DateRangeFilter";
import CatalogueSelect from "./CatalogueSelect";
import ChoiceList from "./ChoiceList";
import QuickFilters from "./QuickFilters";
import { activeQuickFilter } from "./quickFilterOptions";
import {
  sortOptions,
  periodOptions,
  sortSummary,
  timeSummary,
} from "./filterOptions";
import { useArtworkFacets } from "../../hooks/artwork/useArtworkFacets";
import type { ArtworkSort } from "../../types/ArtworkSort";
import type { ArtworkPeriod } from "../../types/ArtworkPeriod";
import type { QuickFilterValues } from "../../types/QuickFilter";

type CatalogueControlsProps = {
  search: string;
  onSearch: (value: string) => void;
  artists: string[];
  onArtistChange: (value: string[]) => void;
  origins: string[];
  onOriginChange: (value: string[]) => void;
  artPeriods: string[];
  onArtPeriodChange: (value: string[]) => void;
  sort: ArtworkSort | undefined;
  onSortChange: (value: ArtworkSort | undefined) => void;
  period: ArtworkPeriod | undefined;
  onPeriodChange: (value: ArtworkPeriod | undefined) => void;
  dateFrom: number | undefined;
  dateTo: number | undefined;
  onDateRangeChange: (from: number | undefined, to: number | undefined) => void;
  dateRangeAvailable?: boolean;
  dateRangeLoading?: boolean;
  dateRangeError?: string;
  minYear: number;
  maxYear: number;
  totalCount: number;
  onReset: () => void;
  onApplyFilters: (values: QuickFilterValues) => void;
  showFilters: boolean;
  onToggleFilters: () => void;
  paginationVisible: boolean;
  galleryVisible: boolean;
};

export default function CatalogueControls({
  search,
  onSearch,
  artists: selectedArtists,
  onArtistChange,
  origins: selectedOrigins,
  onOriginChange,
  artPeriods: selectedArtPeriods,
  onArtPeriodChange,
  sort,
  onSortChange,
  period,
  onPeriodChange,
  dateFrom,
  dateTo,
  onDateRangeChange,
  dateRangeAvailable = true,
  dateRangeLoading = false,
  dateRangeError = "",
  minYear,
  maxYear,
  totalCount,
  onReset,
  onApplyFilters,
  showFilters,
  onToggleFilters,
  paginationVisible,
  galleryVisible,
}: CatalogueControlsProps) {
  const controls = useCatalogueControls({
    search,
    onSearch,
    showFilters,
    onToggleFilters,
    paginationVisible,
    galleryVisible,
  });
  const {
    artistSearchInput,
    setArtistSearchInput,
    artistSearch,
    openSections,
    toggleSection,
    isMobileLayout,
    filterPanelRef,
    handleFilterPanelKeyDown,
    resetSearch,
  } = controls;
  const dateRange = useCatalogueDateRange({
    dateFrom,
    dateTo,
    minYear,
    maxYear,
  });

  const {
    options: facets,
    loading: facetsLoading,
    error: facetsError,
  } = useArtworkFacets(
    {
      search,
      artistSearch,
      artists: selectedArtists,
      origins: selectedOrigins,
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

  const currentFilters = {
    search,
    artists: selectedArtists,
    origins: selectedOrigins,
    artPeriods: selectedArtPeriods,
    sort,
    period,
    dateFrom,
    dateTo,
  };

  function handleApplyQuickFilter(values: QuickFilterValues) {
    resetSearch();
    dateRange.resetDateRange();
    onApplyFilters(values);
  }

  function handleReset() {
    resetSearch();
    dateRange.resetDateRange();
    onReset();
  }

  // AI was primary used here to get the styling we wanted for the filter options.
  return (
    <div className="contents">
      <CatalogueToolbar
        {...controls}
        showFilters={showFilters}
        onToggleFilters={onToggleFilters}
        totalCount={totalCount}
        galleryVisible={galleryVisible}
        paginationVisible={paginationVisible}
      />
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
        className={`fixed inset-y-0 left-0 z-51 flex w-[min(88vw,25rem)] flex-col overflow-y-auto overflow-x-hidden scrollbar-subtle border-r border-[#d8d4d1] bg-white px-5 pt-6 shadow-[8px_0_30px_rgba(0,0,0,0.18)] transition-none dark:border-[#45413c] dark:bg-[#171615] lg:sticky lg:top-20 lg:bottom-auto lg:col-start-1 lg:row-start-2 lg:row-span-3 lg:z-auto lg:max-h-[calc(100dvh-5rem)] lg:w-auto lg:min-w-0 lg:self-start lg:border-r lg:px-0 lg:pb-6 lg:pt-0 lg:pr-2 lg:shadow-none lg:overflow-hidden lg:transition-[transform,opacity] lg:duration-300 lg:ease-out motion-reduce:lg:transition-none scroll-mt-4 ${showFilters ? "translate-x-0 opacity-100 lg:pointer-events-auto" : "-translate-x-full pointer-events-none opacity-0 lg:-translate-x-2 lg:pointer-events-none lg:opacity-0"}`}
        aria-label="Artwork filters"
      >
        <div className="min-w-0 flex-1 overflow-x-hidden scrollbar-subtle lg:min-h-0 lg:overflow-y-auto lg:overscroll-y-contain lg:px-2">
          <FilterSection
            title="Sort"
            selectedLabel={sortSummary(sort)}
            open={openSections.has("sort")}
            onToggle={() => toggleSection("sort")}
          >
            <div className="grid grid-cols-[minmax(0,1fr)] gap-2 pb-4 pt-0.5">
              <label htmlFor="artwork-sort" className="sr-only">
                Sort by
              </label>
              <CatalogueSelect
                inputId="artwork-sort"
                instanceId="artwork-sort"
                className="w-full text-sm"
                options={sortOptions}
                value={sortOptions.find(
                  (option) => option.value === (sort ?? ""),
                )}
                onChange={(option) => onSortChange(option?.value || undefined)}
                isSearchable={false}
              />
            </div>
          </FilterSection>

          <FilterSection
            title="Art periods"
            selectedCount={selectedArtPeriods.length}
            open={openSections.has("artPeriod")}
            onToggle={() => toggleSection("artPeriod")}
          >
            <FacetFilter
              id="art-period-filter"
              label="Art period"
              plural="art periods"
              options={facets.artPeriods}
              selected={selectedArtPeriods}
              onChange={onArtPeriodChange}
              loading={facetsLoading}
              error={facetsError}
            />
          </FilterSection>

          <FilterSection
            title="Country"
            selectedCount={selectedOrigins.length}
            open={openSections.has("origin")}
            onToggle={() => toggleSection("origin")}
          >
            <FacetFilter
              id="origin-filter"
              label="Origin"
              plural="origins"
              options={facets.origins}
              selected={selectedOrigins}
              onChange={onOriginChange}
              loading={facetsLoading}
              error={facetsError}
            />
          </FilterSection>

          <FilterSection
            title="Time travel"
            selectedLabel={timeSummary(period, dateFrom, dateTo)}
            open={openSections.has("period")}
            onToggle={() => toggleSection("period")}
          >
            <div className="grid grid-cols-[minmax(0,1fr)] gap-2 pb-4 pt-0.5">
              <ChoiceList
                name="artwork-period"
                legend="Made in"
                type="radio"
                choices={availablePeriodOptions}
                selected={[period ?? ""]}
                onChange={([value]) =>
                  onPeriodChange((value as ArtworkPeriod) || undefined)
                }
              />
              {dateRangeLoading ? (
                <p
                  role="status"
                  className="mt-3 text-sm text-[#80766f] dark:text-[#b6aaa0]"
                >
                  Loading year range...
                </p>
              ) : dateRangeError ? (
                <p
                  role="alert"
                  className="mt-3 text-sm text-red-700 dark:text-red-400"
                >
                  Could not load year range: {dateRangeError}
                </p>
              ) : dateRangeAvailable ? (
                <DateRangeFilter
                  {...dateRange}
                  dateFrom={dateFrom}
                  dateTo={dateTo}
                  minYear={minYear}
                  maxYear={maxYear}
                  onDateRangeChange={onDateRangeChange}
                />
              ) : (
                <p className="mt-3 text-sm text-[#80766f] dark:text-[#b6aaa0]">
                  No dated artworks available.
                </p>
              )}
            </div>
          </FilterSection>

          <FilterSection
            title="Artists"
            selectedCount={selectedArtists.length}
            open={openSections.has("artists")}
            onToggle={() => toggleSection("artists")}
          >
            <FacetFilter
              id="artist-filter"
              label="Artist"
              plural="artists"
              options={facets.artists}
              selected={selectedArtists}
              onChange={onArtistChange}
              loading={facetsLoading}
              error={facetsError}
              searchQuery={artistSearchInput}
              onSearchQueryChange={setArtistSearchInput}
              searching={Boolean(artistSearch)}
              orderByCount
            />
          </FilterSection>

          <FilterSection
            title="Try a filter"
            open={openSections.has("quick")}
            onToggle={() => toggleSection("quick")}
            selectedLabel={activeQuickFilter(currentFilters)?.label}
          >
            <QuickFilters
              current={currentFilters}
              onApply={handleApplyQuickFilter}
              onClear={handleReset}
            />
          </FilterSection>
        </div>

        <div className="sticky bottom-0 -mx-5 mt-auto flex gap-3 border-t border-[#dedbd8] bg-white px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] dark:border-[#45413c] dark:bg-[#171615] lg:sticky lg:bottom-0 lg:mx-0 lg:justify-between lg:border-0 lg:bg-white lg:px-2 lg:pb-2 lg:pt-4 dark:lg:bg-[#171615]">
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
