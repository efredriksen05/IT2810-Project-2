import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { MemoryRouter } from "react-router-dom";
import CatalogueControls from "../components/catalogue/CatalogueControls";
import { useArtworkFacets } from "../hooks/artwork/useArtworkFacets";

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
  countries: [{ value: "India", count: 3 }],
  cultures: [{ value: "Indian", count: 2 }],
  artPeriods: [{ value: "Mughal", count: 2 }],
  periods: [{ value: "BEFORE_1500", count: 2 }],
};

function createProps(
  overrides: Partial<ComponentProps<typeof CatalogueControls>> = {},
): ComponentProps<typeof CatalogueControls> {
  return {
    search: "",
    onSearch: vi.fn(),
    artists: [],
    onArtistChange: vi.fn(),
    countries: [],
    onCountryChange: vi.fn(),
    cultures: [],
    onCultureChange: vi.fn(),
    artPeriods: [],
    onArtPeriodChange: vi.fn(),
    sort: undefined,
    onSortChange: vi.fn(),
    period: undefined,
    onPeriodChange: vi.fn(),
    dateFrom: undefined,
    dateTo: undefined,
    onDateRangeChange: vi.fn(),
    minYear: -8000,
    maxYear: 2026,
    totalCount: 25,
    onReset: vi.fn(),
    showFilters: false,
    onToggleFilters: vi.fn(),
    paginationVisible: false,
    galleryVisible: false,
    ...overrides,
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

    const input = screen.getByRole("combobox", { name: "Artist" });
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

    await user.click(screen.getByText("Hokusai (3)"));

    expect(onArtistChange).toHaveBeenCalledWith(["Hokusai"]);
  });

  it("opens multiple filter categories independently", async () => {
    const user = userEvent.setup();
    render(<CatalogueControls {...createProps({ showFilters: true })} />, {
      wrapper: MemoryRouter,
    });

    await user.click(screen.getByRole("button", { name: /Around the world/ }));
    await user.click(screen.getByRole("button", { name: "Culture" }));

    expect(screen.getByRole("group", { name: "Country" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Culture" })).toBeInTheDocument();
  });

  it("shows only country options with matching artworks", async () => {
    const user = userEvent.setup();
    render(<CatalogueControls {...createProps({ showFilters: true })} />, {
      wrapper: MemoryRouter,
    });

    await user.click(screen.getByRole("button", { name: /Around the world/ }));

    expect(
      screen.getByRole("checkbox", { name: "India (3)" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Japan")).not.toBeInTheDocument();
  });

  it("keeps the searchable select when a filter has many options", async () => {
    const user = userEvent.setup();
    mockedUseArtworkFacets.mockReturnValue({
      options: { ...facetOptions, countries: manyOptions("Country", 6) },
      loading: false,
      error: "",
    });
    render(<CatalogueControls {...createProps({ showFilters: true })} />, {
      wrapper: MemoryRouter,
    });

    await user.click(screen.getByRole("button", { name: /Around the world/ }));

    expect(
      screen.getByRole("combobox", { name: "Country" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  });

  it("keeps the direct options while new options load", async () => {
    const user = userEvent.setup();
    const props = createProps({ showFilters: true });
    const { rerender } = render(<CatalogueControls {...props} />, {
      wrapper: MemoryRouter,
    });

    await user.click(screen.getByRole("button", { name: /Around the world/ }));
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

  it("shows a message instead of an empty dropdown when nothing matches", async () => {
    const user = userEvent.setup();
    mockedUseArtworkFacets.mockReturnValue({
      options: { ...facetOptions, countries: [] },
      loading: false,
      error: "",
    });
    render(<CatalogueControls {...createProps({ showFilters: true })} />, {
      wrapper: MemoryRouter,
    });

    await user.click(screen.getByRole("button", { name: /Around the world/ }));

    expect(
      screen.getByText("No countries with matching artworks"),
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

  it("allows adding another country to the current selection", async () => {
    const user = userEvent.setup();
    const onCountryChange = vi.fn();
    mockedUseArtworkFacets.mockReturnValue({
      options: {
        ...facetOptions,
        countries: [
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
          countries: ["India"],
          onCountryChange,
        })}
      />,
      { wrapper: MemoryRouter },
    );

    await user.click(screen.getByRole("button", { name: /Around the world/ }));
    await user.click(screen.getByRole("checkbox", { name: "France (2)" }));

    expect(onCountryChange).toHaveBeenCalledWith(["India", "France"]);
  });

  it("keeps an unavailable selected country visible and removable", async () => {
    const user = userEvent.setup();
    const onCountryChange = vi.fn();
    render(
      <CatalogueControls
        {...createProps({
          showFilters: true,
          countries: ["India", "Japan"],
          onCountryChange,
        })}
      />,
      { wrapper: MemoryRouter },
    );

    await user.click(screen.getByRole("button", { name: /Around the world/ }));

    const japan = screen.getByRole("checkbox", { name: "Japan" });
    expect(japan).toBeChecked();
    await user.click(japan);
    expect(onCountryChange).toHaveBeenCalledWith(["India"]);
  });

  it("clears selected filters", async () => {
    const user = userEvent.setup();
    const onReset = vi.fn();
    render(
      <CatalogueControls
        {...createProps({
          showFilters: true,
          countries: ["India"],
          cultures: ["Indian"],
          artPeriods: ["Mughal"],
          onReset,
        })}
      />,
      { wrapper: MemoryRouter },
    );

    await user.click(screen.getByRole("button", { name: "Clear all" }));
    expect(onReset).toHaveBeenCalledOnce();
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
