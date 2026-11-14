import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router-dom";
import ArtCataloguePage from "../pages/ArtCataloguePage";
import ArtworkDetailPage from "../pages/ArtworkDetailPage";

const { artwork } = vi.hoisted(() => ({
  artwork: {
    id: 123,
    title: "Test artwork",
    artist_display: "Test artist",
    image_url: null,
  },
}));

vi.mock("../hooks/artwork/useArtworkYearBounds", () => ({
  useArtworkYearBounds: () => ({
    bounds: { minYear: 1500, maxYear: 2020 },
    loading: false,
    error: "",
  }),
}));

vi.mock("../hooks/artwork/useArtworks", () => ({
  useArtworks: () => ({
    artworks: [artwork],
    totalCount: 1,
    loading: false,
    error: "",
  }),
}));
vi.mock("../hooks/artwork/useArtwork", () => ({
  useArtwork: () => ({ artwork, loading: false, error: "" }),
}));
vi.mock("../hooks/artwork/useArtworkFacets", () => ({
  useArtworkFacets: () => ({
    options: {
      artists: [],
      countries: [],
      cultures: [],
      artPeriods: [],
      periods: [],
    },
    loading: false,
    error: "",
  }),
}));
vi.mock("../hooks/common/useElementVisibility", () => ({
  useElementVisibility: () => ({
    elementRef: { current: null },
    isVisible: true,
  }),
}));
// This test exercises history and filter state independently of scroll restoration.
vi.mock("../hooks/catalogue/useCatalogueScrollRestoration", () => ({
  useCatalogueScrollRestoration: () => {},
}));

function BrowserHistoryControls() {
  const navigate = useNavigate();
  return <button onClick={() => navigate(-1)}>Browser back</button>;
}

function renderCatalogue() {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <BrowserHistoryControls />
      <Routes>
        <Route path="/" element={<ArtCataloguePage />} />
        <Route path="/artworks/:id" element={<ArtworkDetailPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("catalogue browser navigation", () => {
  it("restores the open filter panel and search after returning from an artwork", async () => {
    const user = userEvent.setup();
    renderCatalogue();
    await user.click(screen.getByRole("button", { name: "Show filters" }));
    await user.type(
      screen.getByLabelText("Search artworks by title or artist"),
      "Test",
    );
    await user.click(screen.getByRole("button", { name: "Search artworks" }));
    await user.click(
      screen.getByRole("heading", { name: "Test artwork", level: 3 }),
    );
    expect(
      screen.getByRole("heading", { name: "Test artwork", level: 1 }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Back to catalogue" }),
    ).toHaveAttribute("href", "/?search=Test");
    await user.click(screen.getByRole("button", { name: "Browser back" }));
    expect(
      screen.getByRole("button", { name: "Hide filters" }),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText("Search artworks by title or artist"),
    ).toHaveValue("Test");
  });

  it("restores the open filters when using the artwork back link", async () => {
    const user = userEvent.setup();
    renderCatalogue();
    await user.click(screen.getByRole("button", { name: "Show filters" }));
    await user.click(
      screen.getByRole("heading", { name: "Test artwork", level: 3 }),
    );
    await user.click(screen.getByRole("link", { name: "Back to catalogue" }));
    expect(
      screen.getByRole("button", { name: "Hide filters" }),
    ).toBeInTheDocument();
  });

  it("keeps the filter panel closed when it was closed before opening an artwork", async () => {
    const user = userEvent.setup();
    renderCatalogue();
    await user.click(
      screen.getByRole("heading", { name: "Test artwork", level: 3 }),
    );
    await user.click(screen.getByRole("button", { name: "Browser back" }));
    expect(
      screen.getByRole("button", { name: "Show filters" }),
    ).toBeInTheDocument();
  });
});
