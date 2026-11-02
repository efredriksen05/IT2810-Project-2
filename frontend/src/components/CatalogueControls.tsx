import { useEffect, useState, type SubmitEvent } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { useArtists } from "../hooks/useArtists";
import Select from "react-select";
import type { ArtworkSort } from "../types/ArtworkSort";

type CatalogueControlsProps = {
  onSearch: (value: string) => void;
  artist: string;
  onArtistChange: (value: string) => void;
  sort: ArtworkSort | undefined;
  onSortChange: (value: ArtworkSort | undefined) => void;
  totalCount: number;
  onReset: () => void;
  showFilters: boolean;
  onToggleFilters: () => void;
  paginationVisible: boolean;
};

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

export default function CatalogueControls({
  onSearch,
  artist,
  onArtistChange,
  sort,
  onSortChange,
  totalCount,
  onReset,
  showFilters,
  onToggleFilters,
  paginationVisible,
}: CatalogueControlsProps) {
  const [searchInput, setSearchInput] = useState("");
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [openSection, setOpenSection] = useState<"sort" | "artists" | null>(null);
  const [artistSearchInput, setArtistSearchInput] = useState("");
  const [artistSearch, setArtistSearch] = useState("");

  const {
    artists,
    loading: artistsLoading,
    error: artistsError,
  } = useArtists(artistSearch, showFilters);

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
    if (paginationVisible) setMobileSearchOpen(false);
  }, [paginationVisible]);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    onSearch(searchInput);
    setMobileSearchOpen(false);
  }

  function handleReset() {
    setSearchInput("");
    setArtistSearchInput("");
    setArtistSearch("");
    onReset();
  }

  // AI was primary used here to get the styling we wanted for the filter options.
  return (
    <div className="contents">
      <div className="col-span-full row-start-1 hidden min-h-16 flex-wrap items-center gap-3 border-y border-[#dedbd8] pb-3 pt-[2rem] lg:flex lg:gap-5 lg:pb-4 lg:pt-[9rem]">
        <button
          type="button"
          onClick={onToggleFilters}
          aria-expanded={showFilters}
          aria-controls="catalogue-filters"
          className="inline-flex cursor-pointer items-center gap-3 border-0 bg-transparent px-0 py-1 text-[0.95rem] text-[#80766f] hover:text-[#292624] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#80766f] lg:text-base"
        >
          <SlidersHorizontal size={19} strokeWidth={1.5} aria-hidden="true" />
          {showFilters ? "Hide filters" : "Show filters"}
        </button>

        <form role="search" onSubmit={handleSubmit} className="ml-auto flex min-w-32 flex-1 lg:w-full lg:max-w-[27rem] lg:flex-none">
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
            className="min-w-0 flex-1 rounded-none border border-r-0 border-[#d7d3d0] bg-white px-2.5 py-2 text-sm text-[#292624] placeholder:text-gray-500 focus:border-[#80766f] focus:outline-2 focus:outline-[#80766f] lg:px-3"
          />

          <button
            type="submit"
            className="grid shrink-0 cursor-pointer place-items-center border border-[#d7d3d0] bg-white px-3 text-[#514943] hover:bg-[#f4f1ee] focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-[#80766f] lg:px-4"
            aria-label="Search artworks"
          >
            <Search size={18} aria-hidden="true" />
          </button>
        </form>
        <p className="m-0 hidden shrink-0 whitespace-nowrap text-[0.95rem] text-[#80766f] lg:block">
          {totalCount} {totalCount === 1 ? "result" : "results"}
        </p>
      </div>
      <div
        className={`fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-md border border-[#dedbd8] bg-white/95 p-2 shadow-lg backdrop-blur transition duration-200 lg:hidden ${paginationVisible ? "pointer-events-none translate-y-24 opacity-0" : "translate-y-0 opacity-100"}`}
      >
        <button
          type="button"
          onClick={onToggleFilters}
          aria-expanded={showFilters}
          aria-controls="catalogue-filters"
          className="inline-flex min-h-12 cursor-pointer items-center gap-2 border-0 bg-white px-4 text-base text-[#80766f] shadow-sm"
        >
          <SlidersHorizontal size={19} strokeWidth={1.5} aria-hidden="true" />
          Filter
        </button>
        <button
          type="button"
          onClick={() => setMobileSearchOpen((current) => !current)}
          aria-expanded={mobileSearchOpen}
          aria-label={mobileSearchOpen ? "Close search" : "Open search"}
          className="grid min-h-12 min-w-12 cursor-pointer place-items-center border-0 bg-white text-[#292624] shadow-sm"
        >
          <Search size={21} aria-hidden="true" />
        </button>
      </div>
      {mobileSearchOpen && !paginationVisible && (
        <form
          role="search"
          onSubmit={handleSubmit}
          className="fixed bottom-24 left-4 right-4 z-40 flex border border-[#d7d3d0] bg-white p-2 shadow-lg lg:hidden"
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
            className="min-w-0 flex-1 border border-r-0 border-[#d7d3d0] px-3 py-2 text-sm text-[#292624] focus:outline-2 focus:outline-[#80766f]"
          />
          <button
            type="submit"
            aria-label="Search artworks"
            className="grid cursor-pointer place-items-center border border-[#d7d3d0] bg-white px-4 text-[#514943]"
          >
            <Search size={18} aria-hidden="true" />
          </button>
        </form>
      )}
      {showFilters && (
        <button
          className="fixed inset-0 z-50 block h-full w-full cursor-pointer border-0 bg-black/40 lg:hidden"
          onClick={onToggleFilters}
          aria-label="Close filters"
        />
      )}
      <aside
        id="catalogue-filters"
        hidden={!showFilters}
        className={`${showFilters ? "flex" : "hidden"} fixed inset-y-0 left-0 z-[51] w-[min(88vw,25rem)] flex-col overflow-y-auto border-r border-[#d8d4d1] bg-white px-5 pt-6 shadow-[8px_0_30px_rgb(0_0_0_/_12%)] lg:static lg:col-start-1 lg:row-start-2 lg:row-span-4 lg:z-auto lg:w-auto lg:self-stretch lg:border-r lg:px-0 lg:pb-6 lg:pt-0 lg:pr-4 lg:shadow-none`}
        aria-label="Artwork filters"
      >
        <div className="flex-1">
          <section className="border-b border-[#dedbd8]">
            <button
              type="button"
              className="flex w-full cursor-pointer items-center justify-between border-0 bg-transparent py-4 pr-4 text-left font-sans text-sm uppercase tracking-[0.16em] text-[#282523]"
              aria-expanded={openSection === "sort"}
              onClick={() => setOpenSection(openSection === "sort" ? null : "sort")}
            >
              <span>Sort</span><span className={`h-2 w-2 border-b-[1.5px] border-r-[1.5px] border-current transition-transform ${openSection === "sort" ? "-translate-y-0.5 rotate-225" : "-translate-y-0.5 rotate-45"}`} aria-hidden="true" />
            </button>
            {openSection === "sort" && (
              <div className="grid gap-2 pb-4 pt-0.5">
                <label htmlFor="artwork-sort" className="text-xs text-[#80766f]">Sort by</label>
                <Select
                  inputId="artwork-sort"
                  instanceId="artwork-sort"
                  className="w-full text-sm"
                  options={sortOptions}
                  value={sortOptions.find((option) => option.value === (sort ?? ""))}
                  onChange={(option) => onSortChange(option?.value || undefined)}
                  isSearchable={false}
                  theme={(theme) => ({
                    ...theme,
                    borderRadius: 2,
                    colors: { ...theme.colors, primary: "#80766f", primary25: "#f4f1ee", primary50: "#e8e3df", primary75: "#d8d0ca" },
                  })}
                />
              </div>
            )}
          </section>

          <section className="border-b border-[#dedbd8]">
            <button
              type="button"
              className="flex w-full cursor-pointer items-center justify-between border-0 bg-transparent py-4 pr-4 text-left font-sans text-sm uppercase tracking-[0.16em] text-[#282523]"
              aria-expanded={openSection === "artists"}
              onClick={() => setOpenSection(openSection === "artists" ? null : "artists")}
            >
              <span>Artists</span><span className={`h-2 w-2 border-b-[1.5px] border-r-[1.5px] border-current transition-transform ${openSection === "artists" ? "-translate-y-0.5 rotate-225" : "-translate-y-0.5 rotate-45"}`} aria-hidden="true" />
            </button>
            {openSection === "artists" && (
              <div className="grid gap-2 pb-4 pt-0.5">
                <label htmlFor="artist-filter" className="text-xs text-[#80766f]">Artist</label>
                <Select
                  inputId="artist-filter"
                  instanceId="artist-filter"
                  className="w-full text-sm"
                  theme={(theme) => ({
                    ...theme,
                    borderRadius: 2,
                    colors: {
                      ...theme.colors,
                      primary: "#80766f",
                      primary25: "#f4f1ee",
                      primary50: "#e8e3df",
                      primary75: "#d8d0ca",
                    },
                  })}
                  options={artists.map((name) => ({ value: name, label: name }))}
                  value={artist ? { value: artist, label: artist } : null}
                  onChange={(option) => onArtistChange(option?.value ?? "")}
                  inputValue={artistSearchInput}
                  onInputChange={(value) => setArtistSearchInput(value)}
                  isClearable
                  isLoading={artistsLoading}
                  filterOption={null}
                  placeholder="Search or select an artist..."
                  loadingMessage={() => "Loading artists..."}
                  noOptionsMessage={() => artistsLoading ? "Loading artists..." : "No matching artists"}
                />

                {artistsError && (
                  <p role="alert" className="mt-2 text-sm text-red-700">
                    Could not load artists: {artistsError}
                  </p>
                )}
              </div>
            )}
          </section>
        </div>

        <div className="sticky bottom-0 -mx-5 mt-auto flex gap-3 border-t border-[#dedbd8] bg-white px-5 py-3 [padding-bottom:max(0.85rem,env(safe-area-inset-bottom))] lg:static lg:mx-0 lg:justify-between lg:border-0 lg:bg-transparent lg:px-0 lg:pb-0 lg:pt-4">
          <button type="button" onClick={handleReset} className="flex-1 cursor-pointer border border-[#80766f] bg-transparent px-3 py-3 text-sm text-[#514943] hover:bg-[#f4f1ee] lg:flex-none">Clear all</button>
          <button type="button" onClick={onToggleFilters} className="flex-1 cursor-pointer border border-[#80766f] bg-[#80766f] px-3 py-3 text-sm text-white hover:bg-[#6f655f] lg:hidden">Close filters</button>
        </div>
      </aside>
    </div>
  );
}
