type MetDates = {
  objectDate?: string | null;
  objectBeginDate?: number | null;
  objectEndDate?: number | null;
};

// Converts artwork dates from The Met into a consistent format
export function normalizeArtworkDates(artwork: MetDates) {
  // Checks if the artwork date is explicitly marked as unknown
  const explicitlyUnknown = /\b(?:unknown|undated|not dated)\b/i.test(
    artwork.objectDate ?? "",
  );

  // Returns the year if valid, otherwise null
  function normalizeYear(value: number | null | undefined) {
    return !explicitlyUnknown &&
      typeof value === "number" &&
      Number.isInteger(value)
      ? value
      : null;
  }

  // Returns the normalized start and end years
  return {
    date_start: normalizeYear(artwork.objectBeginDate),
    date_end: normalizeYear(artwork.objectEndDate),
  };
}
