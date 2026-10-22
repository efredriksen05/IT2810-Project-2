import { useState, type SubmitEvent } from "react";
import { Search } from "lucide-react";

type CatalogueControlsProps = {
  onSearch: (value: string) => void;
};

export default function CatalogueControls({
  onSearch,
}: CatalogueControlsProps) {
  const [searchInput, setSearchInput] = useState("");

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    onSearch(searchInput);
  }

  return (
    <div className="mx-8 border-t border-gray-300 pt-8">
      <form
        role="search"
        onSubmit={handleSubmit}
        className="flex w-full"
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
          className="min-w-0 flex-1 rounded-l border border-gray-300 bg-gray-100 px-3 py-3 text-sm text-gray-900 placeholder:text-gray-500 focus:border-gray-600 focus:outline-none"
        />

        <button
          type="submit"
          className="shrink-0 cursor-pointer rounded-r bg-gray-600 px-4 py-3 text-sm text-white hover:bg-gray-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700"
          aria-label="Search artworks"
        >
          <Search size={18} aria-hidden="true" />
        </button>
      </form>
    </div>
  );
}