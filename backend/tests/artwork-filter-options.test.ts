import { describe, expect, it } from "vitest";
import {
  fetchArtists,
  fetchArtworkFacets,
  fetchFilteredArtworks,
} from "./helpers/artworkApi.js";

describe("Artwork filter options API", () => {
  it("returns unique, non-empty artist options and paginates them", async () => {
    const combined = await fetchArtists(undefined, 10, 0);
    const firstPage = await fetchArtists(undefined, 5, 0);
    const secondPage = await fetchArtists(undefined, 5, 5);

    expect(firstPage).toHaveLength(5);
    expect(secondPage).toHaveLength(5);
    expect([...firstPage, ...secondPage]).toEqual(combined);
    expect(new Set(combined).size).toBe(combined.length);
    expect(combined.every((artist) => artist.trim().length > 0)).toBe(true);
  });

  it("searches artist options without case sensitivity", async () => {
    const lowercase = await fetchArtists("sargent");
    const uppercase = await fetchArtists("SARGENT");

    expect(lowercase).toContain("John Singer Sargent");
    expect(uppercase).toEqual(lowercase);
  });

  it("returns positive facet counts that match filtered artwork totals", async () => {
    const facets = await fetchArtworkFacets();
    const checks = [
      {
        option: facets.artists[0],
        makeFilter: (value: string) => ({ artists: [value] }),
      },
      {
        option: facets.countries[0],
        makeFilter: (value: string) => ({ countries: [value] }),
      },
      {
        option: facets.cultures[0],
        makeFilter: (value: string) => ({ cultures: [value] }),
      },
      {
        option: facets.artPeriods[0],
        makeFilter: (value: string) => ({ artPeriods: [value] }),
      },
    ];

    for (const { option, makeFilter } of checks) {
      expect(option).toBeDefined();
      expect(option!.count).toBeGreaterThan(0);

      const result = await fetchFilteredArtworks(makeFilter(option!.value), 1);
      expect(result.totalCount).toBe(option!.count);
    }

    for (const group of [
      facets.artists,
      facets.countries,
      facets.cultures,
      facets.artPeriods,
    ]) {
      expect(group.every((option) => option.count > 0)).toBe(true);
    }
  });

  it("removes countries that cannot match a selected culture", async () => {
    const allFacets = await fetchArtworkFacets();
    const culturesByRarity = [...allFacets.cultures].sort(
      (a, b) => a.count - b.count,
    );
    let unavailableCombination:
      { country: string; culture: string } | undefined;

    for (const culture of culturesByRarity) {
      const cultureFacets = await fetchArtworkFacets({
        cultures: [culture.value],
      });
      const availableCountries = new Set(
        cultureFacets.countries.map(({ value }) => value),
      );
      const unavailableCountry = allFacets.countries.find(
        ({ value }) => !availableCountries.has(value),
      );

      if (unavailableCountry) {
        unavailableCombination = {
          country: unavailableCountry.value,
          culture: culture.value,
        };
        break;
      }
    }
    expect(unavailableCombination).toBeDefined();

    const result = await fetchFilteredArtworks(
      {
        countries: [unavailableCombination!.country],
        cultures: [unavailableCombination!.culture],
      },
      1,
    );
    expect(result.totalCount).toBe(0);
  });

  it("narrows culture and art-period options as other filters are selected", async () => {
    const allFacets = await fetchArtworkFacets();
    let filteredSelection:
      | {
          country: string;
          culture: string;
          unavailableCulture: string;
          artPeriod: string;
        }
      | undefined;

    for (const countryOption of [...allFacets.countries].sort(
      (a, b) => b.count - a.count,
    )) {
      const countryFacets = await fetchArtworkFacets({
        countries: [countryOption.value],
      });
      const unavailableCulture = allFacets.cultures.find(
        ({ value }) =>
          !countryFacets.cultures.some(
            (candidate) => candidate.value === value,
          ),
      );

      for (const cultureOption of countryFacets.cultures) {
        const cultureFacets = await fetchArtworkFacets({
          countries: [countryOption.value],
          cultures: [cultureOption.value],
        });
        const unavailableArtPeriod = allFacets.artPeriods.find(
          ({ value }) =>
            !cultureFacets.artPeriods.some(
              (candidate) => candidate.value === value,
            ),
        );

        if (unavailableCulture && unavailableArtPeriod) {
          filteredSelection = {
            country: countryOption.value,
            culture: cultureOption.value,
            unavailableCulture: unavailableCulture.value,
            artPeriod: unavailableArtPeriod.value,
          };
          break;
        }
      }
      if (filteredSelection) break;
    }
    expect(filteredSelection).toBeDefined();

    const unavailableCultureResult = await fetchFilteredArtworks(
      {
        countries: [filteredSelection!.country],
        cultures: [filteredSelection!.unavailableCulture],
      },
      1,
    );
    const unavailableArtPeriodResult = await fetchFilteredArtworks(
      {
        countries: [filteredSelection!.country],
        cultures: [filteredSelection!.culture],
        artPeriods: [filteredSelection!.artPeriod],
      },
      1,
    );
    expect(unavailableCultureResult.totalCount).toBe(0);
    expect(unavailableArtPeriodResult.totalCount).toBe(0);
  });

  it("offers only time periods with results for the active country", async () => {
    const allFacets = await fetchArtworkFacets();
    const country = allFacets.countries[0]?.value;
    expect(country).toBeDefined();

    const countryFacets = await fetchArtworkFacets({ countries: [country!] });
    const periods = [
      "BEFORE_1500",
      "YEARS_1500_1799",
      "YEARS_1800_1899",
      "YEARS_1900_PLUS",
    ] as const;

    for (const period of periods) {
      const result = await fetchFilteredArtworks(
        { countries: [country!], period },
        1,
      );
      const option = countryFacets.periods.find(
        (candidate) => candidate.value === period,
      );
      expect(option !== undefined).toBe(result.totalCount > 0);
      if (option) expect(option.count).toBe(result.totalCount);
    }
  });

  it("keeps selected filter groups available when calculating another group", async () => {
    const allFacets = await fetchArtworkFacets();
    let selection:
      { country: string; culture: string; count: number } | undefined;

    for (const country of [...allFacets.countries].sort(
      (a, b) => b.count - a.count,
    )) {
      const countryFacets = await fetchArtworkFacets({
        countries: [country.value],
      });
      const culture = countryFacets.cultures[0];
      if (culture) {
        selection = {
          country: country.value,
          culture: culture.value,
          count: culture.count,
        };
        break;
      }
    }
    expect(selection).toBeDefined();

    const result = await fetchFilteredArtworks(
      {
        countries: [selection!.country],
        cultures: [selection!.culture],
      },
      1,
    );
    expect(result.totalCount).toBe(selection!.count);
  });
});
