import { useState } from "react";
import type { ArtworkFacetOption } from "../../hooks/artwork/useArtworkFacets";
import CatalogueSelect from "./CatalogueSelect";
import ChoiceList from "./ChoiceList";
import { MAX_DIRECT_OPTIONS } from "./filterOptions";

type FacetFilterProps = {
  id: string;
  label: string;
  noun: string;
  plural: string;
  options: ArtworkFacetOption[];
  selected: string[];
  onChange: (values: string[]) => void;
  loading: boolean;
  error: string;
  inputValue?: string;
  onInputChange?: (value: string) => void;
  searching?: boolean;
  serverSearch?: boolean;
  menuPortalTarget?: HTMLElement | null;
  menuPlacement?: "auto" | "bottom";
};

export default function FacetFilter({
  id,
  label,
  noun,
  plural,
  options,
  selected,
  onChange,
  loading,
  error,
  inputValue,
  onInputChange,
  searching = false,
  serverSearch = false,
  menuPortalTarget,
  menuPlacement = "bottom",
}: FacetFilterProps) {
  const selectOptions = options.map(({ value, count }) => ({
    value,
    label: `${value} (${count})`,
  }));
  const selectedOptions = selected.map(
    (value) =>
      selectOptions.find((option) => option.value === value) ?? {
        value,
        label: value,
      },
  );
  // Selected values without matching artworks stay visible so they can be removed.
  const choices = [
    ...selectOptions,
    ...selectedOptions.filter(
      (option) => !selectOptions.some(({ value }) => value === option.value),
    ),
  ];

  const isSearching = searching || Boolean(inputValue);
  const fewChoices = !isSearching && choices.length <= MAX_DIRECT_OPTIONS;
  // Keep the current layout while options load, so the filter does not flicker.
  const [showChoices, setShowChoices] = useState(fewChoices && !loading);
  if ((!loading || isSearching) && showChoices !== fewChoices) {
    setShowChoices(fewChoices);
  }

  // Wait for the first options before choosing a layout, so focus is not lost
  // when a dropdown is swapped for a list.
  const waitingForOptions = loading && options.length === 0 && !isSearching;

  return (
    <div className="grid gap-2 pb-4 pt-0.5">
      {waitingForOptions ? (
        <>
          <p className="m-0 text-xs text-[#80766f] dark:text-[#b6aaa0]">
            {label}
          </p>
          <p
            role="status"
            className="m-0 text-sm text-[#80766f] dark:text-[#b6aaa0]"
          >
            Updating available {plural}...
          </p>
        </>
      ) : showChoices && choices.length === 0 ? (
        // Nothing to choose, so show a message instead of an empty dropdown.
        <>
          <p className="m-0 text-xs text-[#80766f] dark:text-[#b6aaa0]">
            {label}
          </p>
          <p className="m-0 text-sm text-[#80766f] dark:text-[#b6aaa0]">
            No {plural} with matching artworks
          </p>
        </>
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
        <>
          <label
            htmlFor={id}
            className="text-xs text-[#80766f] dark:text-[#b6aaa0]"
          >
            {label}
          </label>
          <CatalogueSelect
            inputId={id}
            instanceId={id}
            menuPortalTarget={menuPortalTarget}
            menuPosition={menuPortalTarget ? "fixed" : "absolute"}
            menuPlacement={menuPlacement}
            styles={{ menuPortal: (base) => ({ ...base, zIndex: 52 }) }}
            className="w-full text-sm"
            options={selectOptions}
            value={selectedOptions}
            onChange={(values) =>
              onChange(values.map((option) => option.value))
            }
            inputValue={inputValue}
            onInputChange={onInputChange}
            {...(serverSearch ? { filterOption: null } : {})}
            isMulti
            isClearable
            isLoading={loading}
            placeholder={`Search or select ${/^[aeiou]/i.test(noun) ? "an" : "a"} ${noun}...`}
            loadingMessage={() => `Updating available ${plural}...`}
            noOptionsMessage={() =>
              loading
                ? `Updating available ${plural}...`
                : `No ${plural} with matching artworks`
            }
          />
        </>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          Could not load filter options: {error}
        </p>
      )}
    </div>
  );
}
