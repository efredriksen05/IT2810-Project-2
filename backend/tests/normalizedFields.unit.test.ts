import { describe, expect, it } from "vitest";
import {
  NORMALIZED_FIELDS_VERSION,
  buildNormalizedFields,
  comparableValue,
  searchWords,
} from "../src/features/artworks/normalizedFields.js";

describe("derived artwork fields", () => {
  it.each([
    ["Cézanne", ["cezanne"]],
    ["Albrecht Dürer", ["albrecht", "durer"]],
    ["Jean-Baptiste Greuze", ["jean", "baptiste", "greuze"]],
    ["Georgia O'Keeffe", ["georgia", "o", "keeffe"]],
    ["“The Starry Night”, 1889", ["the", "starry", "night", "1889"]],
    ["Night  NIGHT night", ["night"]],
    [".* ()", []],
  ])("splits %j into search words", (text, expected) => {
    expect(searchWords(text)).toEqual(expected);
  });

  it("compares filter values without spacing, letter case or dash style", () => {
    expect(comparableValue(" Edo Period (1615–1868) ")).toBe(
      "edo period (1615-1868)",
    );
  });

  it("builds the search, filter and sort fields for an artwork", () => {
    expect(
      buildNormalizedFields({
        title: "“Madame Cézanne”",
        artist_display: " Paul Cézanne ",
        country: " France ",
        culture: "French",
        period: "Post—Impressionism",
        date_start: 1888,
        date_end: null,
      }),
    ).toEqual({
      version: NORMALIZED_FIELDS_VERSION,
      searchWords: ["madame", "cezanne", "paul"],
      artist: "Paul Cézanne",
      country: "france",
      culture: "french",
      period: "post-impressionism",
      origins: ["France"],
      yearStart: 1888,
      yearEnd: 1888,
      dateUnknown: 0,
      titleSort: "Madame Cézanne",
      artistSort: "Paul Cézanne",
      artistUnknown: 0,
    });
  });

  it("marks unknown dates and artists so they sort last", () => {
    const fields = buildNormalizedFields({
      title: "Untitled",
      artist_display: " Unknown ",
      date_start: null,
      date_end: 1500,
    });

    expect(fields).toMatchObject({
      artist: "Unknown",
      yearStart: null,
      yearEnd: null,
      dateUnknown: 1,
      artistUnknown: 1,
      origins: [],
      country: null,
    });
  });
});
