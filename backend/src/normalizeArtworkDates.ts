type MetDates = {
  objectDate?: string | null;
  objectBeginDate?: number | null;
  objectEndDate?: number | null;
};

export function normalizeArtworkDates(artwork: MetDates) {
  const explicitlyUnknown = /\b(?:unknown|undated|not dated)\b/i.test(
    artwork.objectDate ?? "",
  );

  function normalizeYear(value: number | null | undefined) {
    return !explicitlyUnknown &&
      typeof value === "number" &&
      Number.isInteger(value)
      ? value
      : null;
  }

  return {
    date_start: normalizeYear(artwork.objectBeginDate),
    date_end: normalizeYear(artwork.objectEndDate),
  };
}
