import { describe, expect, it } from "vitest";
import {
  EMPTY_CATALOGUE_FILTERS,
  readCatalogueFilters,
  readPage,
  writeCatalogueFilters,
} from "../lib/catalogueSearchParams";

describe("catalogue filters in the URL", () => {
  it("reads every filter from the URL", () => {
    const params = new URLSearchParams(
      "?search=bowl&artist=Monet&artist=Degas&origin=France&artPeriod=Edo&sort=YEAR_DESC&dateFrom=-500&dateTo=1900",
    );
    expect(readCatalogueFilters(params)).toEqual({
      search: "bowl",
      artists: ["Monet", "Degas"],
      origins: ["France"],
      artPeriods: ["Edo"],
      sort: "YEAR_DESC",
      period: undefined,
      dateFrom: -500,
      dateTo: 1900,
    });
  });

  it("ignores values the catalogue does not support", () => {
    const filters = readCatalogueFilters(
      new URLSearchParams("?sort=PRICE&period=LATER&dateFrom=abc&dateTo="),
    );
    expect(filters.sort).toBeUndefined();
    expect(filters.period).toBeUndefined();
    expect(filters.dateFrom).toBeUndefined();
    expect(filters.dateTo).toBeUndefined();
  });

  it("leaves out empty list values", () => {
    const filters = readCatalogueFilters(
      new URLSearchParams("?artist=&origin=%20&artPeriod=&artPeriod=Edo"),
    );
    expect(filters.artists).toEqual([]);
    expect(filters.origins).toEqual([]);
    expect(filters.artPeriods).toEqual(["Edo"]);
  });

  it("leaves out decimal years and years too large for the API", () => {
    const filters = readCatalogueFilters(
      new URLSearchParams("?dateFrom=1800.5&dateTo=99999999999"),
    );
    expect(filters.dateFrom).toBeUndefined();
    expect(filters.dateTo).toBeUndefined();
  });

  it.each([
    ["", 1],
    ["?page=abc", 1],
    ["?page=-3", 1],
    ["?page=2.7", 2],
    ["?page=7", 7],
  ])("reads %j as page %i", (query, expected) => {
    expect(readPage(new URLSearchParams(query), 12)).toBe(expected);
  });

  it("keeps very large page numbers within what the API accepts", () => {
    for (const page of ["999999999", "1e400"]) {
      const result = readPage(new URLSearchParams(`?page=${page}`), 12);
      // The offset of the page must fit in a GraphQL Int
      expect((result - 1) * 12).toBeLessThanOrEqual(2_147_483_647);
      expect(result).toBeGreaterThan(1_000_000);
    }
  });

  it("reads a year range written backwards the right way round", () => {
    const filters = readCatalogueFilters(
      new URLSearchParams("?dateFrom=1900&dateTo=1800"),
    );
    expect([filters.dateFrom, filters.dateTo]).toEqual([1800, 1900]);
  });

  it("reads old country and culture links as origins without duplicates", () => {
    const filters = readCatalogueFilters(
      new URLSearchParams("?origin=Japan&country=Japan&culture=American"),
    );
    expect(filters.origins).toEqual(["Japan", "American"]);
  });

  it("only writes the changed filters and starts again from the first page", () => {
    const params = new URLSearchParams("?search=bowl&artist=Monet&page=4");
    const next = writeCatalogueFilters(params, { artists: ["Degas"] });
    expect(next.toString()).toBe("search=bowl&artist=Degas");
    // The original parameters are left untouched
    expect(params.get("page")).toBe("4");
  });

  it("removes empty values and old origin parameters", () => {
    const params = new URLSearchParams(
      "?search=bowl&country=Japan&sort=TITLE_ASC",
    );
    const next = writeCatalogueFilters(params, {
      search: "",
      origins: ["France"],
      sort: undefined,
      dateFrom: 1800,
    });
    expect(next.toString()).toBe("origin=France&dateFrom=1800");
  });

  it("writes nothing for the empty filters", () => {
    expect(
      writeCatalogueFilters(new URLSearchParams(), EMPTY_CATALOGUE_FILTERS)
        .size,
    ).toBe(0);
  });
});
