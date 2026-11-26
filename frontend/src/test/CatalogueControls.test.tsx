import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { MemoryRouter } from "react-router-dom";
import CatalogueControls from "../components/catalogue/CatalogueControls";
import { useArtworkFacets } from "../hooks/artwork/useArtworkFacets";
import { QUICK_FILTERS } from "../components/catalogue/quickFilterOptions";
import type {
  CatalogueFilterActions,
  CatalogueFilters,
} from "../types/CatalogueFilters";

// Mock the same module that CatalogueControls imports
vi.mock("../hooks/artwork/useArtworkFacets", () => ({
  useArtworkFacets: vi.fn(),
}));

const mockedUseArtworkFacets = vi.mocked(useArtworkFacets);

function manyOptions(prefix: string, length: number) {
  return Array.from({ length }, (_, index) => ({
    value: `${prefix} ${index + 1}`,
    count: 1,
  }));
}

const facetOptions = {
  artists: [{ value: "Artist One", count: 4 }],
  origins: [{ value: "India", count: 3 }],
  artPeriods: [{ value: "Mughal", count: 2 }],
  periods: [{ value: "BEFORE_1500", count: 2 }],
  yearBounds: { minYear: -8000, maxYear: 2026 },
};

type ControlsProps = ComponentProps<typeof CatalogueControls>;

// Lets each test override single filters and handlers without building the
// filters and actions objects by hand
function createProps(
  overrides: Partial<
    CatalogueFilters &
      CatalogueFilterActions &
      Omit<ControlsProps, "filters" | "actions">
  > = {},
): ControlsProps {
  const {
    search = "",
    artists = [],
    origins = [],
    artPeriods = [],
    sort,
    period,
    dateFrom,
    dateTo,
    onSearch = vi.fn(),
    onArtistChange = vi.fn(),
    onOriginChange = vi.fn(),
    onArtPeriodChange = vi.fn(),
    onSortChange = vi.fn(),
    onPeriodChange = vi.fn(),
    onDateRangeChange = vi.fn(),
    onApplyFilters = vi.fn(),
    onReset = vi.fn(),
    ...rest
  } = overrides;

  return {
    filters: {
      search,
      artists,
      origins,
      artPeriods,
      sort,
      period,
      dateFrom,
      dateTo,
    },
    actions: {
      onSearch,
      onArtistChange,
      onOriginChange,
      onArtPeriodChange,
      onSortChange,
      onPeriodChange,
      onDateRangeChange,
      onApplyFilters,
      onReset,
    },
    totalCount: 25,
    showFilters: false,
    onToggleFilters: vi.fn(),
    paginationVisible: false,
    galleryVisible: false,
    ...rest,
  };
}

describe("CatalogueControls filters", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mockedUseArtworkFacets.mockReturnValue({
      options: facetOptions,
      loading: false,
      error: "",
    });
  });

  it("moves focus into the desktop filters and restores it on close", () => {
    const props = createProps();
    const { rerender } = render(<CatalogueControls {...props} />, {
      wrapper: MemoryRouter,
    });

    const toggle = screen.getByRole("button", { name: "Show filters" });
    toggle.focus();

    rerender(<CatalogueControls {...props} showFilters />);
    expect(screen.getByRole("button", { name: "Sort" })).toHaveFocus();

    rerender(<CatalogueControls {...props} />);
    expect(toggle).toHaveFocus();
  });

  it("keeps artist search focused across debounced result updates", async () => {
    const user = userEvent.setup();
    const onArtistChange = vi.fn();
    const props = createProps({
      showFilters: true,
      onArtistChange,
    });
    const options = {
      ...facetOptions,
      artists: manyOptions("Artist", 6).concat({ value: "Hokusai", count: 3 }),
    };

    mockedUseArtworkFacets.mockReturnValue({
      options,
      loading: false,
      error: "",
    });

    const { rerender } = render(<CatalogueControls {...props} />, {
      wrapper: MemoryRouter,
    });

    await user.click(screen.getByRole("button", { name: "Artists" }));

    const input = screen.getByRole("searchbox", { name: "Search artists" });
    await user.click(input);

    let searchText = "";

    for (const text of ["Ho", "kusai"]) {
      await user.keyboard(text);
      searchText += text;

      await waitFor(() => {
        expect(mockedUseArtworkFacets).toHaveBeenLastCalledWith(
          expect.objectContaining({ artistSearch: searchText }),
          true,
        );
      });

      mockedUseArtworkFacets.mockReturnValue({
        options: { ...options, artists: [] },
        loading: true,
        error: "",
      });
      rerender(<CatalogueControls {...props} />);

      expect(input).toBeEnabled();
      expect(input).toHaveFocus();
      expect(input).toHaveValue(searchText);

      mockedUseArtworkFacets.mockReturnValue({
        options,
        loading: false,
        error: "",
      });
      rerender(<CatalogueControls {...props} />);

      expect(input).toHaveFocus();
      expect(input).toHaveValue(searchText);
    }

    await user.click(screen.getByRole("checkbox", { name: "Hokusai (3)" }));

    expect(onArtistChange).toHaveBeenCalledWith(["Hokusai"]);
  });

  it("applies a quick filter and marks the active one", async () => {
    const user = userEvent.setup();
    const onApplyFilters = vi.fn();
    const onReset = vi.fn();
    const quickFilter = QUICK_FILTERS[0]!;
    const { rerender } = render(
      <CatalogueControls
        {...createProps({ showFilters: true, onApplyFilters, onReset })}
      />,
      { wrapper: MemoryRouter },
    );

    const section = screen.getByRole("button", { name: "Try a filter" });
    expect(section).toHaveAttribute("aria-expanded", "false");
    await user.click(section);

    const button = screen.getByRole("button", { name: quickFilter.label });
    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(button).toHaveAccessibleDescription(
      "Egypt · New Kingdom · Before 1500 · Year: oldest first",
    );
    await user.click(button);
    expect(onApplyFilters).toHaveBeenCalledWith(quickFilter.values);

    const { origins, artPeriods, period, sort } = quickFilter.values;
    rerender(
      <CatalogueControls
        {...createProps({
          showFilters: true,
          onApplyFilters,
          onReset,
          origins,
          artPeriods,
          period,
          sort,
        })}
      />,
    );
    expect(
      screen.getByRole("button", { name: quickFilter.label }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByRole("button", { name: "Try a filter" }),
    ).toHaveAccessibleDescription(quickFilter.label);

    // Clicking the active quick filter again clears it.
    await user.click(screen.getByRole("button", { name: quickFilter.label }));
    expect(onReset).toHaveBeenCalledOnce();
    expect(onApplyFilters).toHaveBeenCalledOnce();

    // Any extra filter means the quick filter is no longer exactly applied.
    rerender(
      <CatalogueControls
        {...createProps({
          showFilters: true,
          onApplyFilters,
          onReset,
          origins,
          artPeriods,
          period,
          sort,
          search: "tomb",
        })}
      />,
    );
    expect(
      screen.getByRole("button", { name: quickFilter.label }),
    ).toHaveAttribute("aria-pressed", "false");
  });

  it("marks closed sections that have active filters", () => {
    render(
      <CatalogueControls
        {...createProps({
          showFilters: true,
          sort: "TITLE_ASC",
          artPeriods: ["Mughal", "Edo"],
          origins: ["India"],
          dateFrom: 1700,
          dateTo: 1850,
        })}
      />,
      { wrapper: MemoryRouter },
    );

    // The title stays the button's name, and the selection is its description.
    const section = (name: string) => screen.getByRole("button", { name });
    expect(section("Sort")).toHaveAccessibleDescription("Title: A-Z");
    expect(section("Art periods")).toHaveAccessibleDescription("2 selected");
    expect(section("Country")).toHaveAccessibleDescription("1 selected");
    expect(section("Time travel")).toHaveAccessibleDescription("1700–1850");
    expect(section("Artists")).not.toHaveAttribute("aria-describedby");
    expect(section("Art periods")).toHaveAttribute("aria-expanded", "false");
    expect(section("Art periods")).toHaveTextContent("2");
  });

  it("opens multiple filter categories independently", async () => {
    const user = userEvent.setup();
    render(<CatalogueControls {...createProps({ showFilters: true })} />, {
      wrapper: MemoryRouter,
    });

    await user.click(screen.getByRole("button", { name: "Country" }));
    await user.click(screen.getByRole("button", { name: "Art periods" }));

    expect(screen.getByRole("group", { name: "Origin" })).toBeInTheDocument();
    expect(
      screen.getByRole("group", { name: "Art period" }),
    ).toBeInTheDocument();
  });

  it("shows only origin options with matching artworks", async () => {
    const user = userEvent.setup();
    render(<CatalogueControls {...createProps({ showFilters: true })} />, {
      wrapper: MemoryRouter,
    });

    await user.click(screen.getByRole("button", { name: "Country" }));

    expect(
      screen.getByRole("checkbox", { name: "India (3)" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Japan")).not.toBeInTheDocument();
  });

  it("adds a search box above the checkboxes when a filter has many options", async () => {
    const user = userEvent.setup();
    mockedUseArtworkFacets.mockReturnValue({
      options: { ...facetOptions, origins: manyOptions("Origin", 12) },
      loading: false,
      error: "",
    });
    render(<CatalogueControls {...createProps({ showFilters: true })} />, {
      wrapper: MemoryRouter,
    });

    await user.click(screen.getByRole("button", { name: "Country" }));
    expect(screen.getAllByRole("checkbox")).toHaveLength(12);

    await user.type(
      screen.getByRole("searchbox", { name: "Search origins" }),
      "origin 1",
    );
    expect(
      screen.getAllByRole("checkbox").map((box) => box.getAttribute("value")),
    ).toEqual(["Origin 1", "Origin 10", "Origin 11", "Origin 12"]);

    await user.type(
      screen.getByRole("searchbox", { name: "Search origins" }),
      "x",
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      'No origins match "origin 1x"',
    );
  });

  it("lists selected options first and clears them", async () => {
    const user = userEvent.setup();
    const onArtPeriodChange = vi.fn();
    mockedUseArtworkFacets.mockReturnValue({
      options: { ...facetOptions, artPeriods: manyOptions("Period", 8) },
      loading: false,
      error: "",
    });
    render(
      <CatalogueControls
        {...createProps({
          showFilters: true,
          artPeriods: ["Period 7", "Period 3"],
          onArtPeriodChange,
        })}
      />,
      { wrapper: MemoryRouter },
    );

    await user.click(screen.getByRole("button", { name: "Art periods" }));

    expect(
      screen
        .getAllByRole("checkbox")
        .slice(0, 3)
        .map((box) => box.getAttribute("value")),
    ).toEqual(["Period 7", "Period 3", "Period 1"]);
    // The count under the list, not the section button's description.
    expect(
      screen.getByText("2 selected", { selector: "div > span" }),
    ).toBeInTheDocument();

    // Selected options that do not match the search are hidden while searching.
    const search = screen.getByRole("searchbox", {
      name: "Search art periods",
    });
    await user.type(search, "period 3");
    expect(
      screen.getAllByRole("checkbox").map((box) => box.getAttribute("value")),
    ).toEqual(["Period 3"]);
    await user.clear(search);

    await user.click(
      screen.getByRole("button", { name: "Clear selected art periods" }),
    );
    expect(onArtPeriodChange).toHaveBeenCalledWith([]);
  });

  it("lists the artists with the most artworks first", async () => {
    const user = userEvent.setup();
    mockedUseArtworkFacets.mockReturnValue({
      options: {
        ...facetOptions,
        artists: [
          ...manyOptions("Artist", 60),
          { value: "Zed", count: 9 },
          { value: "Bea", count: 9 },
          { value: "Mia", count: 4 },
        ],
      },
      loading: false,
      error: "",
    });
    render(<CatalogueControls {...createProps({ showFilters: true })} />, {
      wrapper: MemoryRouter,
    });

    await user.click(screen.getByRole("button", { name: "Artists" }));

    expect(
      screen
        .getAllByRole("checkbox")
        .slice(0, 3)
        .map((box) => box.getAttribute("value")),
    ).toEqual(["Bea", "Zed", "Mia"]);
    expect(
      screen.getByText(
        "Showing the 50 artists with the most artworks. Search to find more.",
      ),
    ).toBeInTheDocument();
  });

  it("lists at most 50 options until the user searches", async () => {
    const user = userEvent.setup();
    mockedUseArtworkFacets.mockReturnValue({
      options: { ...facetOptions, artPeriods: manyOptions("Period", 80) },
      loading: false,
      error: "",
    });
    render(<CatalogueControls {...createProps({ showFilters: true })} />, {
      wrapper: MemoryRouter,
    });

    await user.click(screen.getByRole("button", { name: "Art periods" }));

    expect(screen.getAllByRole("checkbox")).toHaveLength(50);
    expect(
      screen.getByText("Showing 50 of 80. Search to find more."),
    ).toBeInTheDocument();
  });

  it("keeps the direct options while new options load", async () => {
    const user = userEvent.setup();
    const props = createProps({ showFilters: true });
    const { rerender } = render(<CatalogueControls {...props} />, {
      wrapper: MemoryRouter,
    });

    await user.click(screen.getByRole("button", { name: "Country" }));
    expect(screen.getByRole("checkbox", { name: "India (3)" })).toBeEnabled();

    mockedUseArtworkFacets.mockReturnValue({
      options: facetOptions,
      loading: true,
      error: "",
    });
    rerender(<CatalogueControls {...props} />);

    expect(screen.getByRole("checkbox", { name: "India (3)" })).toBeEnabled();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("waits for the first options before showing a dropdown or list", async () => {
    const user = userEvent.setup();
    mockedUseArtworkFacets.mockReturnValue({
      options: { ...facetOptions, origins: [] },
      loading: true,
      error: "",
    });
    render(<CatalogueControls {...createProps({ showFilters: true })} />, {
      wrapper: MemoryRouter,
    });

    await user.click(screen.getByRole("button", { name: "Country" }));

    expect(screen.getByRole("status")).toHaveTextContent(
      "Updating available origins...",
    );
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  });

  it("shows a message instead of an empty dropdown when nothing matches", async () => {
    const user = userEvent.setup();
    mockedUseArtworkFacets.mockReturnValue({
      options: { ...facetOptions, origins: [] },
      loading: false,
      error: "",
    });
    render(<CatalogueControls {...createProps({ showFilters: true })} />, {
      wrapper: MemoryRouter,
    });

    await user.click(screen.getByRole("button", { name: "Country" }));

    expect(
      screen.getByText("No origins with matching artworks"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("shows time periods as choices that stay usable while loading", async () => {
    const user = userEvent.setup();
    const onPeriodChange = vi.fn();
    mockedUseArtworkFacets.mockReturnValue({
      options: facetOptions,
      loading: true,
      error: "",
    });
    render(
      <CatalogueControls
        {...createProps({ showFilters: true, onPeriodChange })}
      />,
      { wrapper: MemoryRouter },
    );

    await user.click(screen.getByRole("button", { name: "Time travel" }));

    expect(screen.getByRole("radio", { name: "Any time" })).toBeChecked();
    await user.click(screen.getByRole("radio", { name: "Before 1500 (2)" }));
    expect(onPeriodChange).toHaveBeenCalledWith("BEFORE_1500");
  });

  it("allows adding another origin to the current selection", async () => {
    const user = userEvent.setup();
    const onOriginChange = vi.fn();
    mockedUseArtworkFacets.mockReturnValue({
      options: {
        ...facetOptions,
        origins: [
          { value: "India", count: 3 },
          { value: "France", count: 2 },
        ],
      },
      loading: false,
      error: "",
    });
    render(
      <CatalogueControls
        {...createProps({
          showFilters: true,
          origins: ["India"],
          onOriginChange,
        })}
      />,
      { wrapper: MemoryRouter },
    );

    await user.click(screen.getByRole("button", { name: "Country" }));
    await user.click(screen.getByRole("checkbox", { name: "France (2)" }));

    expect(onOriginChange).toHaveBeenCalledWith(["India", "France"]);
  });

  it("shows (0) for a selected art period without matches", async () => {
    const user = userEvent.setup();
    mockedUseArtworkFacets.mockReturnValue({
      options: { ...facetOptions, artPeriods: manyOptions("Period", 6) },
      loading: false,
      error: "",
    });
    render(
      <CatalogueControls
        {...createProps({ showFilters: true, artPeriods: ["Middle Kingdom"] })}
      />,
      { wrapper: MemoryRouter },
    );

    await user.click(screen.getByRole("button", { name: "Art periods" }));

    expect(screen.getByText("Middle Kingdom (0)")).toBeInTheDocument();
  });

  it("keeps an unavailable selected origin visible and removable", async () => {
    const user = userEvent.setup();
    const onOriginChange = vi.fn();
    render(
      <CatalogueControls
        {...createProps({
          showFilters: true,
          origins: ["India", "Japan"],
          onOriginChange,
        })}
      />,
      { wrapper: MemoryRouter },
    );

    await user.click(screen.getByRole("button", { name: "Country" }));

    const japan = screen.getByRole("checkbox", { name: "Japan (0)" });
    expect(japan).toBeChecked();
    await user.click(japan);
    expect(onOriginChange).toHaveBeenCalledWith(["India"]);
  });

  it("clears selected filters", async () => {
    const user = userEvent.setup();
    const onReset = vi.fn();
    render(
      <CatalogueControls
        {...createProps({
          showFilters: true,
          origins: ["India"],
          artPeriods: ["Mughal"],
          onReset,
        })}
      />,
      { wrapper: MemoryRouter },
    );

    await user.click(screen.getByRole("button", { name: "Clear all" }));
    expect(onReset).toHaveBeenCalledOnce();
  });

  it("spans the year slider over the years of the matching artworks", async () => {
    const user = userEvent.setup();
    const props = createProps({ showFilters: true });
    mockedUseArtworkFacets.mockReturnValue({
      options: {
        ...facetOptions,
        yearBounds: { minYear: 1615, maxYear: 1868 },
      },
      loading: false,
      error: "",
    });
    const { rerender } = render(<CatalogueControls {...props} />, {
      wrapper: MemoryRouter,
    });

    await user.click(screen.getByRole("button", { name: "Time travel" }));
    const fromSlider = screen.getByRole("slider", { name: "From year slider" });
    expect(fromSlider).toHaveAttribute("min", "1615");
    expect(fromSlider).toHaveAttribute("max", "1868");

    mockedUseArtworkFacets.mockReturnValue({
      options: {
        ...facetOptions,
        yearBounds: { minYear: -2575, maxYear: 400 },
      },
      loading: false,
      error: "",
    });
    rerender(<CatalogueControls {...props} />);
    expect(
      screen.getByRole("slider", { name: "From year slider" }),
    ).toHaveAttribute("min", "-2575");

    mockedUseArtworkFacets.mockReturnValue({
      options: { ...facetOptions, yearBounds: null },
      loading: false,
      error: "",
    });
    rerender(<CatalogueControls {...props} />);
    expect(
      screen.queryByRole("slider", { name: "From year slider" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText("No matching artworks have a year."),
    ).toBeInTheDocument();
  });

  it("waits for Apply date range before notifying the catalogue", async () => {
    const user = userEvent.setup();
    const onDateRangeChange = vi.fn();
    render(
      <CatalogueControls
        {...createProps({ showFilters: true, onDateRangeChange })}
      />,
      { wrapper: MemoryRouter },
    );

    await user.click(screen.getByRole("button", { name: "Time travel" }));
    fireEvent.change(screen.getByRole("slider", { name: "From year slider" }), {
      target: { value: "1800" },
    });

    expect(onDateRangeChange).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Apply date range" }));
    expect(onDateRangeChange).toHaveBeenCalledWith(1800, undefined);
  });
});

describe("CatalogueControls mobile search", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mockedUseArtworkFacets.mockReturnValue({
      options: facetOptions,
      loading: false,
      error: "",
    });
  });

  it("closes mobile search when pagination appears and allows reopening later", async () => {
    const user = userEvent.setup();
    const props = createProps({
      galleryVisible: true,
    });

    const { rerender } = render(<CatalogueControls {...props} />, {
      wrapper: MemoryRouter,
    });

    const findMobileSearch = () =>
      screen.queryByLabelText("Search artworks by title or artist", {
        selector: "#mobile-artwork-search",
      });

    expect(findMobileSearch()).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Open search" }));
    expect(findMobileSearch()).toBeInTheDocument();

    rerender(<CatalogueControls {...props} paginationVisible={true} />);
    expect(findMobileSearch()).not.toBeInTheDocument();

    rerender(<CatalogueControls {...props} paginationVisible={false} />);
    expect(findMobileSearch()).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Open search" }));
    expect(findMobileSearch()).toBeInTheDocument();
  });
});
