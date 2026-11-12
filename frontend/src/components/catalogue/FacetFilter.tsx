import type { ArtworkFacetOption } from "../../hooks/artwork/useArtworkFacets";
import CatalogueSelect from "./CatalogueSelect";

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

  return (
    <div className="grid gap-2 pb-4 pt-0.5">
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
        onChange={(values) => onChange(values.map((option) => option.value))}
        inputValue={inputValue}
        onInputChange={onInputChange}
        {...(serverSearch ? { filterOption: null } : {})}
        isMulti
        isClearable
        isLoading={loading}
        isDisabled={loading}
        placeholder={`Search or select ${noun === "artist" || noun === "art period" ? "an" : "a"} ${noun}...`}
        loadingMessage={() => `Updating available ${plural}...`}
        noOptionsMessage={() =>
          loading
            ? `Updating available ${plural}...`
            : `No ${plural} with matching artworks`
        }
      />
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          Could not load filter options: {error}
        </p>
      )}
    </div>
  );
}
