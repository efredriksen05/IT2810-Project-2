import { useId } from "react";
import type { CatalogueFilters } from "../../types/CatalogueFilters";
import type { QuickFilterValues } from "../../types/QuickFilter";
import {
  QUICK_FILTERS,
  describeQuickFilter,
  matchesQuickFilter,
} from "../../lib/quickFilters";

type QuickFiltersProps = {
  current: CatalogueFilters;
  onApply: (values: QuickFilterValues) => void;
  onClear: () => void;
};

// Buttons for the ready-made filters. Pressing the active one clears it again.
export default function QuickFilters({
  current,
  onApply,
  onClear,
}: QuickFiltersProps) {
  const idPrefix = useId();

  return (
    <ul
      aria-label="Quick filters"
      className="m-0 grid list-none gap-2 p-0 pb-4 pt-0.5"
    >
      {QUICK_FILTERS.map(({ label, values }, index) => {
        const detailsId = `${idPrefix}-${index}`;
        const active = matchesQuickFilter(current, values);
        return (
          <li key={label}>
            <button
              type="button"
              aria-pressed={active}
              aria-describedby={detailsId}
              onClick={() => (active ? onClear() : onApply(values))}
              className="group w-full cursor-pointer rounded-2px border border-[#cccccc] bg-transparent px-3 py-2 text-left text-sm text-[#333333] hover:border-focus-light hover:bg-surface-hover-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-light aria-pressed:border-[#6f655f] aria-pressed:bg-[#6f655f] aria-pressed:text-white dark:border-[#494540] dark:text-foreground-secondary-dark dark:hover:border-accent-muted-dark dark:hover:bg-surface-hover-dark dark:focus-visible:outline-accent-dark dark:aria-pressed:border-accent-muted-dark dark:aria-pressed:bg-accent-muted-dark dark:aria-pressed:text-canvas-dark"
            >
              <span className="block">{label}</span>
              <span
                id={detailsId}
                aria-hidden="true"
                className="mt-0.5 block text-xs text-[#6f655f] group-aria-pressed:text-white/85 dark:text-foreground-muted-dark dark:group-aria-pressed:text-canvas-dark/80"
              >
                {describeQuickFilter(values)}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
