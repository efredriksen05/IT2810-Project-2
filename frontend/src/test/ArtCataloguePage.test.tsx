import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ArtCataloguePage from "../pages/ArtCataloguePage";
import { useArtworks } from "../hooks/artwork/useArtworks";

vi.mock("../hooks/artwork/useArtworkYearBounds", () => ({
  useArtworkYearBounds: () => ({
    bounds: { minYear: 1400, maxYear: 2026 },
    loading: false,
    error: "",
  }),
}));
vi.mock("../hooks/artwork/useArtworks", () => ({ useArtworks: vi.fn() }));
vi.mock("../components/artwork/ArtworkGrid", () => ({
  default: () => <div>Artwork grid</div>,
}));
vi.mock("../components/catalogue/CatalogueControls", () => ({
  default: () => (
    <div id="catalogue-controls" tabIndex={-1}>
      Catalogue toolbar
    </div>
  ),
}));

function CurrentUrl() {
  const location = useLocation();
  return (
    <output aria-label="Current URL">
      {location.pathname}
      {location.search}
    </output>
  );
}

function renderCatalogue(
  initialEntry: string | { pathname: string; state: object } = "/",
) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <ArtCataloguePage />
      <CurrentUrl />
    </MemoryRouter>,
  );
}

const originalScrollIntoView = Object.getOwnPropertyDescriptor(
  HTMLElement.prototype,
  "scrollIntoView",
);

describe("Catalogue pagination scrolling", () => {
  const scrollIntoView = vi.fn();
  const frames = new Map<number, FrameRequestCallback>();
  let frameId = 0;
  const data = {
    artworks: [{ id: 1, title: "Artwork" }],
    totalCount: 36,
    loading: false,
    error: "",
  };

  function flushFrames() {
    act(() => {
      const pending = [...frames.values()];
      frames.clear();
      pending.forEach((callback) => callback(0));
    });
  }

  beforeEach(() => {
    vi.mocked(useArtworks).mockReset().mockReturnValue(data);
    scrollIntoView.mockReset();
    frames.clear();
    sessionStorage.clear();
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
      configurable: true,
      value: scrollIntoView,
    });
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
      frames.set(++frameId, callback);
      return frameId;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => {
      frames.delete(id);
    });
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    sessionStorage.clear();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    if (originalScrollIntoView)
      Object.defineProperty(
        HTMLElement.prototype,
        "scrollIntoView",
        originalScrollIntoView,
      );
    else Reflect.deleteProperty(HTMLElement.prototype, "scrollIntoView");
  });

  it.each([
    { desktop: false, reducedMotion: false },
    { desktop: true, reducedMotion: false },
    { desktop: false, reducedMotion: true },
  ])(
    "scrolls next and previous pages to the catalogue top ($desktop desktop, $reducedMotion reduced motion)",
    async ({ desktop, reducedMotion }) => {
      const media = window.matchMedia;
      vi.spyOn(window, "matchMedia").mockImplementation((query) => ({
        ...media(query),
        matches: query.includes("reduced-motion") ? reducedMotion : desktop,
      }));
      const user = userEvent.setup();
      renderCatalogue("/?search=painting&artist=Monet");
      flushFrames();
      expect(window.scrollTo).not.toHaveBeenCalled();
      const catalogue = screen.getByRole("region", { name: "Artworks" });
      catalogue.style.paddingTop = desktop ? "144px" : "0px";
      vi.stubGlobal("scrollY", 1700);
      vi.spyOn(catalogue, "getBoundingClientRect").mockReturnValue({
        ...catalogue.getBoundingClientRect(),
        top: -500,
      });
      Object.defineProperty(
        document.getElementById("catalogue-navbar"),
        "offsetHeight",
        { configurable: true, value: 56 },
      );
      const expectedPosition = {
        top: desktop ? 1344 : 1144,
        behavior: reducedMotion ? "auto" : "smooth",
      };
      expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();

      await user.click(screen.getByRole("button", { name: "Next" }));
      flushFrames();
      expect(window.scrollTo).toHaveBeenLastCalledWith(expectedPosition);
      expect(catalogue).toHaveFocus();
      expect(screen.getByLabelText("Current URL")).toHaveTextContent(
        "search=painting&artist=Monet&page=2",
      );
      expect(vi.mocked(useArtworks).mock.calls.at(-1)?.[0]).toBe(2);

      await user.click(screen.getByRole("button", { name: "Previous" }));
      flushFrames();
      expect(window.scrollTo).toHaveBeenCalledTimes(2);
      expect(window.scrollTo).toHaveBeenLastCalledWith(expectedPosition);
      expect(screen.getByLabelText("Current URL")).toHaveTextContent(
        "/?search=painting&artist=Monet",
      );
      expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
    },
  );

  it.each([
    { desktop: true, reducedMotion: false },
    { desktop: false, reducedMotion: true },
  ])(
    "keeps the hero action scrolling to the correct target ($desktop desktop)",
    async ({ desktop, reducedMotion }) => {
      const media = window.matchMedia;
      vi.spyOn(window, "matchMedia").mockImplementation((query) => ({
        ...media(query),
        matches: query.includes("reduced-motion") ? reducedMotion : desktop,
      }));
      renderCatalogue();
      await userEvent.click(
        screen.getByRole("button", { name: "Explore art" }),
      );
      const target = document.getElementById(
        desktop ? "catalogue-controls" : "artwork-catalogue",
      );
      expect(target).toHaveFocus();
      expect(scrollIntoView).toHaveBeenCalledExactlyOnceWith({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "start",
      });
      expect(scrollIntoView.mock.contexts[0]).toBe(target);
      expect(window.scrollTo).not.toHaveBeenCalled();
    },
  );

  it("waits for new results before scrolling when a page is loading", async () => {
    let loading = true;
    vi.mocked(useArtworks).mockImplementation((page) => ({
      ...data,
      loading: page === 2 && loading,
    }));
    const { rerender } = renderCatalogue();
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    flushFrames();
    expect(window.scrollTo).not.toHaveBeenCalled();
    loading = false;
    rerender(
      <MemoryRouter>
        <ArtCataloguePage />
        <CurrentUrl />
      </MemoryRouter>,
    );
    flushFrames();
    expect(window.scrollTo).toHaveBeenCalledOnce();
    expect(window.scrollTo).toHaveBeenCalledWith({
      top: 0,
      behavior: "smooth",
    });
    expect(screen.getByText("Page 2 of 3")).toBeInTheDocument();
  });

  it("preserves the saved scroll position when returning from an artwork", () => {
    renderCatalogue({ pathname: "/", state: { restoreScrollY: 1250 } });
    flushFrames();
    expect(window.scrollTo).toHaveBeenCalledWith(0, 1250);
    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});
