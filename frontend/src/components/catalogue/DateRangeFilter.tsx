import type {
  DateRangeOptions,
  useCatalogueDateRange,
} from "../../hooks/catalogue/useCatalogueDateRange";

type DateRangeFilterProps = DateRangeOptions &
  ReturnType<typeof useCatalogueDateRange> & {
    onDateRangeChange: (
      from: number | undefined,
      to: number | undefined,
    ) => void;
  };

const rangeInputClasses =
  "absolute top-0 left-0 m-0 h-7 w-full appearance-none bg-transparent pointer-events-none [&::-webkit-slider-runnable-track]:h-1 [&::-webkit-slider-runnable-track]:bg-transparent [&::-moz-range-track]:h-1 [&::-moz-range-track]:bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:cursor-grab [&::-webkit-slider-thumb]:w-[18px] [&::-webkit-slider-thumb]:h-[18px] [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-focus-light [&::-webkit-slider-thumb]:shadow-[0_0_0_1px_var(--color-focus-light)] [&:active::-webkit-slider-thumb]:cursor-grabbing [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:cursor-grab [&::-moz-range-thumb]:w-[14px] [&::-moz-range-thumb]:h-[14px] [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-focus-light [&::-moz-range-thumb]:shadow-[0_0_0_1px_var(--color-focus-light)] [&:active::-moz-range-thumb]:cursor-grabbing [&::-webkit-slider-thumb]:-mt-[7px] [&::-webkit-slider-thumb]:appearance-none focus-visible:[outline:2px_solid_var(--year-range-focus-color)] focus-visible:outline-offset-2 [&:focus-visible::-webkit-slider-thumb]:[outline:2px_solid_var(--year-range-focus-color)] [&:focus-visible::-webkit-slider-thumb]:outline-offset-2 [&:focus-visible::-moz-range-thumb]:[outline:2px_solid_var(--year-range-focus-color)] [&:focus-visible::-moz-range-thumb]:outline-offset-2";

// Year fields and a two-handled slider for choosing an exact year range
export default function DateRangeFilter({
  dateFrom,
  dateTo,
  minYear,
  maxYear,
  activeRangeThumb,
  setActiveRangeThumb,
  draftFrom,
  setDraftFrom,
  draftTo,
  setDraftTo,
  rangeStart,
  rangeEnd,
  rangeStartPercent,
  rangeEndPercent,
  hasUnappliedDateRange,
  onDateRangeChange,
}: DateRangeFilterProps) {
  return (
    <div className="mt-3 border-t border-[#eeeae7] pt-3 dark:border-[#45413c]">
      <p className="mb-2 text-xs text-accent-muted-light dark:text-foreground-muted-dark">
        Or choose an exact range
      </p>
      <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
        <label className="grid min-w-0 gap-1.5 text-xs text-foreground-secondary-light dark:text-[#d3ccc3]">
          <span className="flex items-center justify-between gap-2">
            <span>From</span>
            <input
              type="number"
              inputMode="numeric"
              aria-label="From year"
              min={minYear}
              max={draftTo}
              value={draftFrom}
              onChange={(event) => {
                const value = event.currentTarget.valueAsNumber;
                if (!Number.isFinite(value)) return;
                const from = Math.max(minYear, Math.min(value, draftTo));
                setDraftFrom(from);
              }}
              className="w-24 border border-input-border-light px-2 py-1.5 text-right text-sm text-foreground-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-accent-dark dark:border-input-border-dark dark:bg-surface-dark dark:text-foreground-dark"
            />
          </span>
        </label>
        <label className="grid min-w-0 gap-1.5 text-xs text-foreground-secondary-light dark:text-[#d3ccc3]">
          <span className="flex items-center justify-between gap-2">
            <span>To</span>
            <input
              type="number"
              inputMode="numeric"
              aria-label="To year"
              min={draftFrom}
              max={maxYear}
              value={draftTo}
              onChange={(event) => {
                const value = event.currentTarget.valueAsNumber;
                if (!Number.isFinite(value)) return;
                const to = Math.min(maxYear, Math.max(value, draftFrom));
                setDraftTo(to);
              }}
              className="w-24 border border-input-border-light px-2 py-1.5 text-right text-sm text-foreground-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-accent-dark dark:border-input-border-dark dark:bg-surface-dark dark:text-foreground-dark"
            />
          </span>
        </label>
      </div>
      <div
        className="relative mt-4 h-7 touch-pan-y [--year-range-focus-color:var(--color-gray-700)] dark:[--year-range-focus-color:var(--color-accent-dark)]"
        role="group"
        aria-label="Select an artwork date range"
      >
        <div
          className="absolute top-3 inset-x-2.25 h-1 rounded-full bg-[#e5e1de]"
          aria-hidden="true"
        >
          <span
            className="absolute top-0 h-full rounded-[inherit] bg-focus-light"
            style={{
              left: `${rangeStartPercent}%`,
              width: `${rangeEndPercent - rangeStartPercent}%`,
            }}
          />
        </div>
        {/* Two range inputs share one track. The one last touched is raised,
            so a handle can still be grabbed when both are at the same year. */}
        <input
          type="range"
          aria-label="From year slider"
          min={minYear}
          max={maxYear}
          step={1}
          value={rangeStart}
          onFocus={() => setActiveRangeThumb("from")}
          onPointerDown={() => setActiveRangeThumb("from")}
          onChange={(event) => {
            const from = Math.min(Number(event.currentTarget.value), rangeEnd);
            setDraftFrom(from);
          }}
          className={`${rangeInputClasses} ${activeRangeThumb === "from" ? "z-2" : "z-1"}`}
        />
        <input
          type="range"
          aria-label="To year slider"
          min={minYear}
          max={maxYear}
          step={1}
          value={rangeEnd}
          onFocus={() => setActiveRangeThumb("to")}
          onPointerDown={() => setActiveRangeThumb("to")}
          onChange={(event) => {
            const to = Math.max(Number(event.currentTarget.value), rangeStart);
            setDraftTo(to);
          }}
          className={`${rangeInputClasses} ${activeRangeThumb === "to" ? "z-2" : "z-1"}`}
        />
      </div>
      {hasUnappliedDateRange && (
        <button
          type="button"
          // A handle at the end of the slider means no limit on that side
          onClick={() =>
            onDateRangeChange(
              rangeStart <= minYear ? undefined : rangeStart,
              rangeEnd >= maxYear ? undefined : rangeEnd,
            )
          }
          className="mt-3 w-full cursor-pointer border border-accent-muted-light bg-accent-muted-light px-3 py-2.5 text-sm text-white hover:bg-[#6f655f] dark:border-accent-muted-dark dark:bg-[#74685c] dark:hover:bg-[#665b50] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-accent-dark"
        >
          Apply date range
        </button>
      )}
      {(dateFrom !== undefined ||
        dateTo !== undefined ||
        hasUnappliedDateRange) && (
        <button
          type="button"
          onClick={() => {
            setDraftFrom(minYear);
            setDraftTo(maxYear);
            onDateRangeChange(undefined, undefined);
          }}
          className="mt-2 cursor-pointer border-0 bg-transparent p-0 text-xs text-accent-muted-light underline underline-offset-2 hover:text-foreground-light dark:text-[#c0b5aa] dark:hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-accent-dark"
        >
          Clear date range
        </button>
      )}
    </div>
  );
}
