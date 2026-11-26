import { useState } from "react";

export type DateRangeOptions = {
  dateFrom: number | undefined;
  dateTo: number | undefined;
  minYear: number;
  maxYear: number;
};

// The year range the user is choosing. Changes stay as a draft until they are
// applied, so dragging the slider does not send a request for every year.
export function useCatalogueDateRange({
  dateFrom,
  dateTo,
  minYear,
  maxYear,
}: DateRangeOptions) {
  const [activeRangeThumb, setActiveRangeThumb] = useState<"from" | "to">("to");
  const [draftFrom, setDraftFrom] = useState(dateFrom ?? minYear);
  const [draftTo, setDraftTo] = useState(dateTo ?? maxYear);
  const [previousInputs, setPreviousInputs] = useState({
    minYear,
    maxYear,
    dateFrom,
    dateTo,
  });
  // Moves the draft back inside the bounds when the filters or the matching
  // artworks change
  if (
    previousInputs.minYear !== minYear ||
    previousInputs.maxYear !== maxYear ||
    previousInputs.dateFrom !== dateFrom ||
    previousInputs.dateTo !== dateTo
  ) {
    setPreviousInputs({ minYear, maxYear, dateFrom, dateTo });
    const from = Math.min(maxYear, Math.max(minYear, dateFrom ?? minYear));
    setDraftFrom(from);
    setDraftTo(Math.max(from, Math.min(maxYear, dateTo ?? maxYear)));
  }
  const rangeStart = draftFrom;
  const rangeEnd = draftTo;
  const rangeSpan = Math.max(1, maxYear - minYear);
  const rangeStartPercent = ((rangeStart - minYear) / rangeSpan) * 100;
  const rangeEndPercent = ((rangeEnd - minYear) / rangeSpan) * 100;
  // Shows the Apply button only when the draft differs from the active filter
  const hasUnappliedDateRange =
    rangeStart !== (dateFrom ?? minYear) || rangeEnd !== (dateTo ?? maxYear);

  function resetDateRange() {
    setDraftFrom(minYear);
    setDraftTo(maxYear);
  }
  return {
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
    resetDateRange,
  };
}
