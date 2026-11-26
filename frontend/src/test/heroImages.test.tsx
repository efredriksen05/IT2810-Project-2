import { act, render, renderHook, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import Hero from "../components/catalogue/Hero";
import { useMediaQuery } from "../hooks/common/useMediaQuery";
import { useShownThemes } from "../hooks/common/useShownThemes";
import { useThemeStore } from "../store/themeStore";

// Fakes a media query that can be changed during the test
function mockMediaQuery(initial: boolean) {
  let matches = initial;
  const listeners = new Set<() => void>();
  vi.spyOn(window, "matchMedia").mockImplementation(
    (query) =>
      ({
        get matches() {
          return matches;
        },
        media: query,
        addEventListener: (_: string, listener: () => void) =>
          listeners.add(listener),
        removeEventListener: (_: string, listener: () => void) =>
          listeners.delete(listener),
      }) as unknown as MediaQueryList,
  );
  return (next: boolean) => {
    matches = next;
    listeners.forEach((listener) => listener());
  };
}

function heroImageSources() {
  return [...document.querySelectorAll("img")].map((image) =>
    image.getAttribute("src"),
  );
}

afterEach(() => {
  vi.restoreAllMocks();
  useThemeStore.setState({ isDarkMode: false });
});

describe("hero images", () => {
  it("follows changes to a media query", () => {
    const setMatches = mockMediaQuery(false);
    const { result } = renderHook(() => useMediaQuery("(min-width: 1024px)"));
    expect(result.current).toBe(false);

    act(() => setMatches(true));
    expect(result.current).toBe(true);
  });

  it("remembers the themes that have been shown", () => {
    const { result, rerender } = renderHook(
      ({ isDarkMode }) => useShownThemes(isDarkMode),
      { initialProps: { isDarkMode: false } },
    );
    expect(result.current).toEqual({ light: true, dark: false });

    rerender({ isDarkMode: true });
    rerender({ isDarkMode: false });
    expect(result.current).toEqual({ light: true, dark: true });
  });

  it("only loads the active theme's images for the screen size", () => {
    mockMediaQuery(false);
    useThemeStore.setState({ isDarkMode: true });
    render(
      <MemoryRouter>
        <Hero onExploreClick={() => {}} />
      </MemoryRouter>,
    );
    expect(heroImageSources()).toEqual([
      expect.stringContaining("hero-dark-front"),
    ]);
  });

  it("shows both images for the active theme on desktop", () => {
    mockMediaQuery(true);
    render(
      <MemoryRouter>
        <Hero onExploreClick={() => {}} />
      </MemoryRouter>,
    );
    expect(heroImageSources()).toEqual([
      expect.stringContaining("hero-light-back"),
      expect.stringContaining("hero-light-front"),
    ]);
    expect(
      screen.getByRole("img", { name: "Featured artwork" }),
    ).toBeInTheDocument();
  });
});
