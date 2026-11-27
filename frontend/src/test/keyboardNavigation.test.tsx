import { render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRef } from "react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import BackLink from "../components/common/BackLink";
import SkipLink from "../components/common/SkipLink";
import { useFocusOnLoad } from "../hooks/common/useFocusOnLoad";
import { usePageTitle } from "../hooks/common/usePageTitle";

function FocusedHeading({ ready }: { ready: boolean }) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useFocusOnLoad(headingRef, ready);
  return (
    <h1 ref={headingRef} tabIndex={-1}>
      Page heading
    </h1>
  );
}

afterEach(() => {
  document.title = "";
});

describe("keyboard navigation", () => {
  it("sets the page title with the site name", () => {
    const { rerender } = renderHook(({ title }) => usePageTitle(title), {
      initialProps: { title: "Irises" as string | undefined },
    });
    expect(document.title).toBe("Irises | Artex");

    rerender({ title: undefined });
    expect(document.title).toBe("Artex");
  });

  it("focuses the heading once the page is ready", () => {
    const { rerender } = render(<FocusedHeading ready={false} />);
    expect(document.body).toHaveFocus();

    rerender(<FocusedHeading ready />);
    expect(screen.getByRole("heading", { name: "Page heading" })).toHaveFocus();
  });

  it("keeps focus that something else has already moved", () => {
    render(
      <>
        <button type="button" autoFocus>
          Restored
        </button>
        <FocusedHeading ready />
      </>,
    );
    expect(screen.getByRole("button", { name: "Restored" })).toHaveFocus();
  });

  it("shows a skip link first and runs the skip action", async () => {
    const onSkip = vi.fn();
    const user = userEvent.setup();
    render(
      <>
        <SkipLink
          targetId="artwork-catalogue"
          label="Skip to the catalogue"
          onSkip={onSkip}
        />
        <button type="button">Hero action</button>
      </>,
    );

    await user.tab();
    const skipLink = screen.getByRole("link", {
      name: "Skip to the catalogue",
    });
    expect(skipLink).toHaveFocus();

    await user.keyboard("{Enter}");
    expect(onSkip).toHaveBeenCalledOnce();
  });

  it("gives the icon-only back link a name", () => {
    render(
      <MemoryRouter>
        <BackLink to="/profile" label="Back to profile" />
      </MemoryRouter>,
    );
    expect(
      screen.getByRole("link", { name: "Back to profile" }),
    ).toHaveAttribute("href", "/profile");
  });
});
