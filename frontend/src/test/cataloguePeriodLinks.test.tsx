import type { ReactNode } from "react";
import { act, renderHook } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { useCatalogueFilters } from "../hooks/catalogue/useCatalogueFilters";

function renderFilters(query: string) {
  return renderHook(
    () => ({
      filters: useCatalogueFilters(vi.fn()),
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
    expect(result.current.filters.period).toBe(expected);
    expect(result.current.filters.origins).toEqual(["France"]);
  });

  it.each(["", "?period=UNKNOWN"])(
    "ignores missing or invalid periods: %s",
    (query) => {
      const { result } = renderFilters(query);
      expect(result.current.filters.period).toBeUndefined();
    },
  );

  it("reads old country and culture links as origins and replaces them", () => {
    const { result } = renderFilters(
      "?country=Japan&culture=Japan&culture=American",
    );
    expect(result.current.filters.origins).toEqual(["Japan", "American"]);

    act(() => result.current.filters.handleOriginChange(["Japan"]));
    const params = new URLSearchParams(result.current.location.search);
    expect(params.getAll("origin")).toEqual(["Japan"]);
    expect(params.has("country")).toBe(false);
    expect(params.has("culture")).toBe(false);
  });

  it("writes the current period value when a selection changes", () => {
    const { result } = renderFilters("?period=CENTURY_19&country=France");
    act(() => result.current.filters.handlePeriodChange("YEARS_1900_PLUS"));
    const params = new URLSearchParams(result.current.location.search);
    expect(params.get("period")).toBe("YEARS_1900_PLUS");
    expect(params.get("country")).toBe("France");
  });
});
