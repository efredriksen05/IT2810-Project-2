import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  useCatalogueDateRange,
  type DateRangeOptions,
} from "../hooks/catalogue/useCatalogueDateRange";

const initial: DateRangeOptions = {
  minYear: 0,
  maxYear: 0,
  dateFrom: undefined,
  dateTo: undefined,
};

describe("database-backed catalogue year bounds", () => {
  it("initializes the draft when bounds arrive after loading", () => {
    const { result, rerender } = renderHook(
      (props: DateRangeOptions) => useCatalogueDateRange(props),
      { initialProps: initial },
    );
    rerender({ ...initial, minYear: 1450, maxYear: 1990 });
    expect(result.current.draftFrom).toBe(1450);
    expect(result.current.draftTo).toBe(1990);
    expect(result.current.hasUnappliedDateRange).toBe(false);
    expect(result.current.rangeEndPercent).toBe(100);
  });

  it("preserves drafts during ordinary renders and resets to updated URL dates", () => {
    const props = { ...initial, minYear: 1400, maxYear: 2000 };
    const { result, rerender } = renderHook(
      (value: DateRangeOptions) => useCatalogueDateRange(value),
      { initialProps: props },
    );
    act(() => result.current.setDraftFrom(1700));
    rerender({ ...props });
    expect(result.current.draftFrom).toBe(1700);
    rerender({ ...props, dateFrom: 1800, dateTo: 1900 });
    expect(result.current.draftFrom).toBe(1800);
    expect(result.current.draftTo).toBe(1900);
  });

  it("keeps a single-year range finite", () => {
    const { result } = renderHook(() =>
      useCatalogueDateRange({ ...initial, minYear: 1800, maxYear: 1800 }),
    );
    expect(result.current.rangeStartPercent).toBe(0);
    expect(result.current.rangeEndPercent).toBe(0);
  });
});
