import CatalogueToolbar from "./CatalogueToolbar";
import { useCatalogueControls } from "../../hooks/catalogue/useCatalogueControls";
import { useCatalogueDateRange } from "../../hooks/catalogue/useCatalogueDateRange";
import FilterSection from "./FilterSection";
import FacetFilter from "./FacetFilter";
import DateRangeFilter from "./DateRangeFilter";
import CatalogueSelect from "./CatalogueSelect";
import { sortOptions, periodOptions } from "./filterOptions";
import { useArtworkFacets } from "../../hooks/artwork/useArtworkFacets";
import type { ArtworkSort } from "../../types/ArtworkSort";
import type { ArtworkPeriod } from "../../types/ArtworkPeriod";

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
  dateRangeAvailable?: boolean;
  dateRangeLoading?: boolean;
  dateRangeError?: string;
  minYear: number;
  maxYear: number;
  totalCount: number;
  onReset: () => void;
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
  dateRangeAvailable = true,
  dateRangeLoading = false,
  dateRangeError = "",
  minYear,
  maxYear,
  totalCount,
  onReset,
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
        className={`fixed inset-y-0 left-0 z-51 flex w-[min(88vw,25rem)] flex-col overflow-y-auto border-r border-[#d8d4d1] bg-white px-5 pt-6 shadow-[8px_0_30px_r] transition-none dark:border-[#45413c] dark:bg-[#1d1c1a] lg:sticky lg:top-20 lg:bottom-auto lg:col-start-1 lg:row-start-2 lg:row-span-3 lg:z-auto lg:max-h-[calc(100dvh-5rem)] lg:w-auto lg:min-w-0 lg:self-start lg:border-r lg:px-0 lg:pb-6 lg:pt-0 lg:pr-4 lg:shadow-none lg:overflow-hidden lg:transition-[transform,opacity] lg:duration-300 lg:ease-out motion-reduce:lg:transition-none scroll-mt-4 ${showFilters ? "translate-x-0 opacity-100 lg:pointer-events-auto" : "-translate-x-full pointer-events-none opacity-0 lg:-translate-x-2 lg:pointer-events-none lg:opacity-0"}`}
        aria-label="Artwork filters"
      >
        <div className="flex-1 lg:min-h-0 lg:overflow-y-auto lg:overscroll-y-contain">
          <FilterSection
            title="Sort"
            open={openSections.has("sort")}
            onToggle={() => toggleSection("sort")}
          >
            <div className="grid gap-2 pb-4 pt-0.5">
              <label
                htmlFor="artwork-sort"
                className="text-xs text-[#80766f] dark:text-[#b6aaa0]"
              >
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
            title="Culture"
            open={openSections.has("culture")}
            onToggle={() => toggleSection("culture")}
          >
            <FacetFilter
              id="culture-filter"
              label="Culture"
              noun="culture"
              plural="cultures"
              options={facets.cultures}
              selected={selectedCultures}
              onChange={onCultureChange}
              loading={facetsLoading}
              error={facetsError}
            />
          </FilterSection>

          <FilterSection
            title="Art periods"
            open={openSections.has("artPeriod")}
            onToggle={() => toggleSection("artPeriod")}
          >
            <FacetFilter
              id="art-period-filter"
              label="Art period"
              noun="art period"
              plural="art periods"
              options={facets.artPeriods}
              selected={selectedArtPeriods}
              onChange={onArtPeriodChange}
              loading={facetsLoading}
              error={facetsError}
            />
          </FilterSection>

          <FilterSection
            title="Around the world"
            open={openSections.has("country")}
            onToggle={() => toggleSection("country")}
          >
            <FacetFilter
              id="country-filter"
              label="Country"
              noun="country"
              plural="countries"
              options={facets.countries}
              selected={selectedCountries}
              onChange={onCountryChange}
              loading={facetsLoading}
              error={facetsError}
            />
          </FilterSection>

          <FilterSection
            title="Time travel"
            open={openSections.has("period")}
            onToggle={() => toggleSection("period")}
          >
            <div className="grid gap-2 pb-4 pt-0.5">
              <label
                htmlFor="artwork-period"
                className="text-xs text-[#80766f] dark:text-[#b6aaa0]"
              >
                Made in
              </label>
              <CatalogueSelect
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
            open={openSections.has("artists")}
            onToggle={() => toggleSection("artists")}
          >
            <FacetFilter
              id="artist-filter"
              label="Artist"
              noun="artist"
              plural="artists"
              options={facets.artists}
              selected={selectedArtists}
              onChange={onArtistChange}
              loading={facetsLoading}
              error={facetsError}
              inputValue={artistSearchInput}
              onInputChange={setArtistSearchInput}
              serverSearch
              menuPlacement="auto"
              menuPortalTarget={
                isMobileLayout
                  ? undefined
                  : document.getElementById("app-shell")
              }
            />
          </FilterSection>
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
