type ActiveFilterMarkerProps = {
  // Number of selected options, for filters where several can be chosen.
  count?: number;
  // The chosen option, for filters with a single choice such as sorting.
  label?: string;
};

// Shows on a filter section title what is currently selected, so active
// filters are visible while the section is closed. Screen readers get the
// same information from the section button's description instead.
export default function ActiveFilterMarker({
  count = 0,
  label,
}: ActiveFilterMarkerProps) {
  if (count > 0) {
    return (
      <span
        aria-hidden="true"
        className="inline-grid h-5 min-w-5 place-items-center rounded-full bg-[#6f655f] px-1.5 font-sans text-[0.7rem] leading-none tracking-normal text-white dark:bg-accent-muted-dark dark:text-[#1d1c1a]"
      >
        {count}
      </span>
    );
  }

  if (label) {
    return (
      <span
        aria-hidden="true"
        className="basis-full truncate text-xs normal-case tracking-normal text-[#6f655f] dark:text-foreground-muted-dark"
      >
        {label}
      </span>
    );
  }

  return null;
}
