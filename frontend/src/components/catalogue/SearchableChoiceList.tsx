import { useState } from "react";
import { Search } from "lucide-react";
import ChoiceList from "./ChoiceList";

type Choice = { value: string; label: string };

type SearchableChoiceListProps = {
  id: string;
  legend: string;
  plural: string;
  choices: Choice[];
  selected: string[];
  onChange: (values: string[]) => void;
  loading: boolean;
  // Set when the search is done by the server, which already filters choices.
  query?: string;
  onQueryChange?: (value: string) => void;
  // True when choices are ordered by number of artworks, most first.
  orderedByCount?: boolean;
};

// Long lists render only this many rows until the user searches.
const MAX_LISTED_CHOICES = 50;

// A search box above a short, scrollable list of checkboxes, used when a filter
// has too many options to show at once. Selected options are listed first.
export default function SearchableChoiceList({
  id,
  legend,
  plural,
  choices,
  selected,
  onChange,
  loading,
  query: serverQuery,
  onQueryChange,
  orderedByCount = false,
}: SearchableChoiceListProps) {
  const [localQuery, setLocalQuery] = useState("");
  const searchesOnServer = onQueryChange !== undefined;
  const query = searchesOnServer ? (serverQuery ?? "") : localQuery;

  // Selected options move to the top only when the list is opened or the
  // search changes, so a checkbox does not jump away while it is clicked.
  const [pinned, setPinned] = useState(selected);
  const [pinnedForQuery, setPinnedForQuery] = useState(query);
  if (pinnedForQuery !== query) {
    setPinnedForQuery(query);
    setPinned(selected);
  } else if (selected.length === 0 && pinned.length > 0) {
    setPinned([]);
  }

  const searchText = query.trim().toLowerCase();
  const matchesSearch = ({ label }: Choice) =>
    label.toLowerCase().includes(searchText);
  // The server already filtered its results, but selected options are added
  // to them, so those still have to match the search here.
  const matching = searchesOnServer ? choices : choices.filter(matchesSearch);
  const pinnedChoices = pinned.flatMap((value) =>
    choices.filter((choice) => choice.value === value && matchesSearch(choice)),
  );
  const ordered = [
    ...pinnedChoices,
    ...matching.filter(
      (choice) => !pinned.includes(choice.value) && matchesSearch(choice),
    ),
  ];
  const listed = ordered.slice(
    0,
    Math.max(MAX_LISTED_CHOICES, pinnedChoices.length),
  );
  const hiddenCount = ordered.length - listed.length;

  function handleQueryChange(value: string) {
    if (searchesOnServer) onQueryChange(value);
    else setLocalQuery(value);
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-2">
      <div className="relative">
        <label htmlFor={`${id}-search`} className="sr-only">
          Search {plural}
        </label>
        <Search
          aria-hidden="true"
          size={15}
          strokeWidth={1.75}
          className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-accent-muted-light dark:text-foreground-muted-dark"
        />
        <input
          id={`${id}-search`}
          type="search"
          autoComplete="off"
          value={query}
          onChange={(event) => handleQueryChange(event.target.value)}
          placeholder={`Search ${plural}...`}
          className="min-h-38px w-full rounded-2px border border-input-border-light bg-white py-1.5 pr-2 pl-8 text-sm text-[#333333] placeholder:text-[#6f6f6f] hover:border-accent-muted-light focus-visible:border-focus-light focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-focus-light dark:border-input-border-dark dark:bg-surface-dark dark:text-foreground-secondary-dark dark:placeholder:text-[#aaa198] dark:hover:border-accent-muted-dark dark:focus-visible:border-accent-muted-dark dark:focus-visible:ring-accent-muted-dark"
        />
      </div>

      {listed.length > 0 ? (
        // About six rows are visible; the rest scroll inside the list.
        <div className="scrollbar-subtle -mx-1 max-h-52 overflow-y-auto overscroll-contain px-1 py-0.5">
          <ChoiceList
            name={id}
            legend={legend}
            type="checkbox"
            choices={listed}
            selected={selected}
            onChange={onChange}
          />
        </div>
      ) : (
        <p
          role="status"
          className="m-0 text-sm text-accent-muted-light dark:text-foreground-muted-dark"
        >
          {loading
            ? `Updating available ${plural}...`
            : `No ${plural} match "${query.trim()}"`}
        </p>
      )}

      {hiddenCount > 0 && (
        <p className="m-0 text-xs text-accent-muted-light dark:text-foreground-muted-dark">
          {orderedByCount
            ? `Showing the ${listed.length} ${plural} with the most artworks.`
            : `Showing ${listed.length} of ${ordered.length}.`}{" "}
          Search to find more.
        </p>
      )}

      {selected.length > 0 && (
        <div className="flex items-center justify-between text-xs text-accent-muted-light dark:text-foreground-muted-dark">
          <span>{selected.length} selected</span>
          <button
            type="button"
            onClick={() => onChange([])}
            aria-label={`Clear selected ${plural}`}
            className="cursor-pointer border-0 bg-transparent p-0 text-xs text-foreground-secondary-light underline underline-offset-2 hover:text-foreground-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-light dark:text-accent-dark dark:hover:text-white"
          >
            Clear
          </button>
        </div>
      )}
    </div>
  );
}
