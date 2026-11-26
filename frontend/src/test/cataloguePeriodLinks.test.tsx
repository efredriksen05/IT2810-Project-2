import type { ReactNode } from "react";
import { act, renderHook } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { useCatalogueFilters } from "../hooks/catalogue/useCatalogueFilters";

function renderFilters(query: string) {
  return renderHook(
    () => ({
      catalogue: useCatalogueFilters(vi.fn()),
      location: useLocation(),
    }),
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <MemoryRouter initialEntries={[`/${query}`]}>{children}</MemoryRouter>
      ),
    },
  );
}

describe("catalogue period links", () => {
  it.each([
    ["CENTURY_19", "YEARS_1800_1899"],
    ["CENTURY_20_PLUS", "YEARS_1900_PLUS"],
    ["BEFORE_1500", "BEFORE_1500"],
    ["YEARS_1500_1799", "YEARS_1500_1799"],
    ["YEARS_1800_1899", "YEARS_1800_1899"],
    ["YEARS_1900_PLUS", "YEARS_1900_PLUS"],
  ])("maps %s to the supported API value %s", (input, expected) => {
    const { result } = renderFilters(`?period=${input}&country=France`);
    expect(result.current.catalogue.filters.period).toBe(expected);
    expect(result.current.catalogue.filters.origins).toEqual(["France"]);
  });

  it.each(["", "?period=UNKNOWN"])(
    "ignores missing or invalid periods: %s",
    (query) => {
      const { result } = renderFilters(query);
      expect(result.current.catalogue.filters.period).toBeUndefined();
    },
  );

  it("reads old country and culture links as origins and replaces them", () => {
    const { result } = renderFilters(
      "?country=Japan&culture=Japan&culture=American",
    );
    expect(result.current.catalogue.filters.origins).toEqual([
      "Japan",
      "American",
    ]);

    act(() => result.current.catalogue.actions.onOriginChange(["Japan"]));
    const params = new URLSearchParams(result.current.location.search);
    expect(params.getAll("origin")).toEqual(["Japan"]);
    expect(params.has("country")).toBe(false);
    expect(params.has("culture")).toBe(false);
  });

  it("replaces every filter when a quick filter is applied", () => {
    const { result } = renderFilters(
      "?search=bowl&artist=Monet&origin=France&dateFrom=1700&page=3",
    );
    act(() =>
      result.current.catalogue.actions.onApplyFilters({
        artists: ["Edgar Degas", "Edouard Manet"],
        dateFrom: 1870,
        dateTo: 1890,
        sort: "TITLE_ASC",
      }),
    );

    const { catalogue, location } = result.current;
    const { filters } = catalogue;
    expect(filters.search).toBe("");
    expect(filters.artists).toEqual(["Edgar Degas", "Edouard Manet"]);
    expect(filters.origins).toEqual([]);
    expect(filters.dateFrom).toBe(1870);
    expect(filters.dateTo).toBe(1890);
    expect(filters.sort).toBe("TITLE_ASC");
    const params = new URLSearchParams(location.search);
    expect([...params.keys()]).toEqual([
      "artist",
      "artist",
      "sort",
      "dateFrom",
      "dateTo",
    ]);
    expect(params.getAll("artist")).toEqual(["Edgar Degas", "Edouard Manet"]);
  });

  it("writes the current period value when a selection changes", () => {
    const { result } = renderFilters("?period=CENTURY_19&country=France");
    act(() =>
      result.current.catalogue.actions.onPeriodChange("YEARS_1900_PLUS"),
    );
    const params = new URLSearchParams(result.current.location.search);
    expect(params.get("period")).toBe("YEARS_1900_PLUS");
    expect(params.get("country")).toBe("France");
  });
});
