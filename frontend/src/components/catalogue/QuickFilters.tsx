import { useId } from "react";
import type { QuickFilterValues } from "../../types/QuickFilter";
import {
  QUICK_FILTERS,
  describeQuickFilter,
  matchesQuickFilter,
} from "./quickFilterOptions";

type QuickFiltersProps = {
  current: Parameters<typeof matchesQuickFilter>[0];
  onApply: (values: QuickFilterValues) => void;
};

export default function QuickFilters({ current, onApply }: QuickFiltersProps) {
  const idPrefix = useId();

  return (
    <ul
      aria-label="Quick filters"
      className="m-0 grid list-none gap-2 p-0 pb-4 pt-0.5"
    >
      {QUICK_FILTERS.map(({ label, values }, index) => {
        const detailsId = `${idPrefix}-${index}`;
        return (
          <li key={label}>
            <button
              type="button"
              aria-pressed={matchesQuickFilter(current, values)}
              aria-describedby={detailsId}
              onClick={() => onApply(values)}
              className="group w-full cursor-pointer rounded-[2px] border border-[#cccccc] bg-transparent px-3 py-2 text-left text-sm text-[#333333] hover:border-[#80766f] hover:bg-[#f4f1ee] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#80766f] aria-pressed:border-[#6f655f] aria-pressed:bg-[#6f655f] aria-pressed:text-white dark:border-[#494540] dark:text-[#eee9e2] dark:hover:border-[#a99b8d] dark:hover:bg-[#302e2a] dark:focus-visible:outline-[#e6dfd6] dark:aria-pressed:border-[#a99b8d] dark:aria-pressed:bg-[#a99b8d] dark:aria-pressed:text-[#171615]"
            >
              <span className="block">{label}</span>
              <span
                id={detailsId}
                aria-hidden="true"
                className="mt-0.5 block text-xs text-[#6f655f] group-aria-pressed:text-white/85 dark:text-[#b6aaa0] dark:group-aria-pressed:text-[#171615]/80"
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
