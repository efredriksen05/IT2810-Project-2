import { act, render } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useScrollToTopOnNavigate } from "../hooks/common/useScrollToTopOnNavigate";

function Page() {
  useScrollToTopOnNavigate();
  return null;
}

function renderAt(path: string) {
  const router = createMemoryRouter(
    [
      { path: "/", element: <Page /> },
      { path: "/profile", element: <Page /> },
    ],
    { initialEntries: [path] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("scroll position when navigating", () => {
  it("keeps the position when the same page only changes its state or filters", () => {
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    const router = renderAt("/");

    // Opening the filter panel and changing a filter both replace the entry
    act(
      () =>
        void router.navigate("/", {
          replace: true,
          state: { showFilters: true },
        }),
    );
    act(() => void router.navigate("/?search=monet", { replace: true }));

    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("starts a new page at the top", () => {
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    const router = renderAt("/");

    act(() => void router.navigate("/profile"));

    expect(scrollTo).toHaveBeenCalledWith(0, 0);
  });

  it("leaves back and forward to the page", () => {
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    const router = renderAt("/");
    act(() => void router.navigate("/profile"));
    scrollTo.mockClear();

    act(() => void router.navigate(-1));

    expect(scrollTo).not.toHaveBeenCalled();
  });
});
