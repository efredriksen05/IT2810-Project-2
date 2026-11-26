import { useState } from "react";
import type { ArtworkFacetOption } from "../../types/ArtworkFacets";
import ChoiceList from "./ChoiceList";
import SearchableChoiceList from "./SearchableChoiceList";
import { MAX_DIRECT_OPTIONS } from "../../lib/catalogueFilterOptions";

type FacetFilterProps = {
  id: string;
  label: string;
  plural: string;
  options: ArtworkFacetOption[];
  selected: string[];
  onChange: (values: string[]) => void;
  loading: boolean;
  error: string;
  // Set for filters whose search runs on the server, such as artists.
  searchQuery?: string;
  onSearchQueryChange?: (value: string) => void;
  searching?: boolean;
  // Lists options with the most artworks first instead of alphabetically.
  orderByCount?: boolean;
};

export default function FacetFilter({
  id,
  label,
  plural,
  options,
  selected,
  onChange,
  loading,
  error,
  searchQuery,
  onSearchQueryChange,
  searching = false,
  orderByCount = false,
}: FacetFilterProps) {
  const isSearching = searching || Boolean(searchQuery);
  const orderedOptions = orderByCount
    ? [...options].sort(
        (a, b) => b.count - a.count || a.value.localeCompare(b.value, "en"),
      )
    : options;
  const optionChoices = orderedOptions.map(({ value, count }) => ({
    value,
    label: `${value} (${count})`,
  }));
  // Selected values without matching artworks stay visible so they can be
  // removed, and show (0) once the options are up to date. While searching,
  // the options only cover the search, so no count is shown.
  const choices = [
    ...optionChoices,
    ...selected
      .filter((value) => !options.some((option) => option.value === value))
      .map((value) => ({
        value,
        label: loading || isSearching ? value : `${value} (0)`,
      })),
  ];

  const fewChoices = !isSearching && choices.length <= MAX_DIRECT_OPTIONS;
  // Keep the current layout while options load, so the filter does not flicker.
  const [showChoices, setShowChoices] = useState(fewChoices && !loading);
  if ((!loading || isSearching) && showChoices !== fewChoices) {
    setShowChoices(fewChoices);
  }

  // Wait for the first options before choosing a layout, so focus is not lost
  // when the search box appears or disappears.
  const waitingForOptions = loading && options.length === 0 && !isSearching;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-2 pb-4 pt-0.5">
      {waitingForOptions ? (
        <p
          role="status"
          className="m-0 text-sm text-accent-muted-light dark:text-foreground-muted-dark"
        >
          Updating available {plural}...
        </p>
      ) : showChoices && choices.length === 0 ? (
        // Nothing to choose, so show a message instead of an empty list.
        <p className="m-0 text-sm text-accent-muted-light dark:text-foreground-muted-dark">
          No {plural} with matching artworks
        </p>
      ) : showChoices ? (
        <ChoiceList
          name={id}
          legend={label}
          type="checkbox"
          choices={choices}
          selected={selected}
          onChange={onChange}
        />
      ) : (
        <SearchableChoiceList
          id={id}
          legend={label}
          plural={plural}
          choices={choices}
          selected={selected}
          onChange={onChange}
          loading={loading}
          query={searchQuery}
          onQueryChange={onSearchQueryChange}
          orderedByCount={orderByCount}
        />
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          Could not load filter options: {error}
        </p>
      )}
    </div>
  );
}
