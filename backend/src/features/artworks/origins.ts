// Groups the many country and culture spellings in the Met data into one
// origin per present-day country, so "American", "United States" and
// "India (Rajasthan, Mewar)" each become a single filter option.

// Maps nationalities, regions and old names to the origin they belong to.
const ORIGIN_ALIASES: Record<string, string> = {
  american: "United States",
  "united states": "United States",
  british: "United Kingdom",
  england: "United Kingdom",
  english: "United Kingdom",
  uk: "United Kingdom",
  chinese: "China",
  dutch: "Netherlands",
  netherlandish: "Netherlands",
  "southern netherlands": "Netherlands",
  french: "France",
  german: "Germany",
  italian: "Italy",
  mexican: "Mexico",
  "new spain": "Mexico",
  peruvian: "Peru",
  spanish: "Spain",
  "north spanish": "Spain",
  "spanish american": "Spanish Colonial",
  "western india": "India",
  "north india": "India",
  "south india": "India",
  "west bengal": "India",
  "western tibet": "Tibet",
  "central tibet": "Tibet",
  "eastern tibet": "Tibet",
};

// Returns the origins a single country or culture value belongs to.
export function normalizeOrigin(value: string): string[] {
  // Keeps the main place: drops details in brackets, question marks and
  // anything after the first comma, such as a city or region.
  const mainPlace = value
    .replace(/\(.*?\)|\[.*?\]|\?/g, "")
    .split(",")[0]!
    .replace(/^(probably|present-day)\s+/i, "")
    .trim();

  const origins = mainPlace
    .split(/\s+and\s+/i)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => ORIGIN_ALIASES[part.toLowerCase()] ?? capitalize(part));

  return [...new Set(origins)];
}

// Returns every origin for an artwork, combining its country and culture.
export function originsOf(...values: unknown[]): string[] {
  const origins = values.flatMap((value) =>
    typeof value === "string" ? normalizeOrigin(value) : [],
  );
  return [...new Set(origins)];
}

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
