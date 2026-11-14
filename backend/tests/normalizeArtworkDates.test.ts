import { describe, expect, it } from "vitest";
import { normalizeArtworkDates } from "../src/features/artworks/normalizeDates.js";

describe("normalizeArtworkDates", () => {
  it("preserves numeric dates when display text is empty", () => {
    expect(
      normalizeArtworkDates({
        objectDate: "",
        objectBeginDate: 1200,
        objectEndDate: 1279,
      }),
    ).toEqual({ date_start: 1200, date_end: 1279 });
  });

  it("treats explicitly unknown dates as missing", () => {
    expect(
      normalizeArtworkDates({
        objectDate: "date unknown",
        objectBeginDate: 1,
        objectEndDate: 1929,
      }),
    ).toEqual({ date_start: null, date_end: null });
  });

  it("preserves negative years and zero", () => {
    expect(
      normalizeArtworkDates({
        objectBeginDate: -100,
        objectEndDate: 0,
      }),
    ).toEqual({ date_start: -100, date_end: 0 });
  });

  it("returns null for missing or invalid years", () => {
    expect(normalizeArtworkDates({})).toEqual({
      date_start: null,
      date_end: null,
    });

    expect(
      normalizeArtworkDates({
        objectBeginDate: Number.NaN,
        objectEndDate: 1883.5,
      }),
    ).toEqual({ date_start: null, date_end: null });
  });
});
