import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import Pagination from "../components/common/Pagination";

function pageNumbers() {
  return screen
    .getAllByRole("button", { name: /^Page \d+$/ })
    .map((button) => Number(button.textContent));
}

describe("Pagination", () => {
  it.each([0, 1])("hides pagination when there are %s pages", (totalPages) => {
    render(
      <Pagination page={1} totalPages={totalPages} onPageChange={vi.fn()} />,
    );
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  });

  it("matches the prototype near the first page and marks the current page", () => {
    render(<Pagination page={2} totalPages={25} onPageChange={vi.fn()} />);
    expect(pageNumbers()).toEqual([1, 2, 24, 25]);
    expect(screen.getAllByText("...")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Page 2" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("button", { name: "Page 1" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it.each([
    { page: 1, total: 5, expected: [1, 2, 3, 4, 5] },
    { page: 3, total: 6, expected: [1, 2, 3, 4, 6] },
    { page: 12, total: 25, expected: [1, 11, 12, 13, 25] },
    { page: 24, total: 25, expected: [1, 2, 24, 25] },
    { page: 300, total: 300, expected: [1, 2, 299, 300] },
  ])(
    "keeps first, last and current pages available for $page of $total",
    ({ page, total, expected }) => {
      render(
        <Pagination page={page} totalPages={total} onPageChange={vi.fn()} />,
      );
      expect(pageNumbers()).toEqual(expected);
      expect(
        screen.getByRole("button", { name: `Page ${page}` }),
      ).toHaveAttribute("aria-current", "page");
      // The number of controls remains bounded even with hundreds of pages.
      expect(screen.getAllByRole("button").length).toBeLessThanOrEqual(7);
    },
  );

  it("supports direct jumps to first, last and nearby pages", async () => {
    const onPageChange = vi.fn();
    const user = userEvent.setup();
    render(
      <Pagination page={12} totalPages={25} onPageChange={onPageChange} />,
    );
    await user.click(screen.getByRole("button", { name: "Page 1" }));
    await user.click(screen.getByRole("button", { name: "Page 25" }));
    await user.click(screen.getByRole("button", { name: "Page 13" }));
    expect(onPageChange.mock.calls).toEqual([[1], [25], [13]]);
  });

  it("keeps previous/next navigation working and prevents requests outside the page range", async () => {
    const onPageChange = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(
      <Pagination page={1} totalPages={25} onPageChange={onPageChange} />,
    );
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Previous" }));
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(onPageChange).toHaveBeenCalledExactlyOnceWith(2);
    onPageChange.mockClear();
    rerender(
      <Pagination page={25} totalPages={25} onPageChange={onPageChange} />,
    );
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Next" }));
    await user.click(screen.getByRole("button", { name: "Previous" }));
    expect(onPageChange).toHaveBeenCalledExactlyOnceWith(24);
  });

  it("supports keyboard activation and does not refetch the current page", async () => {
    const onPageChange = vi.fn();
    const user = userEvent.setup();
    render(<Pagination page={2} totalPages={25} onPageChange={onPageChange} />);
    screen.getByRole("button", { name: "Page 25" }).focus();
    await user.keyboard("{Enter}");
    expect(onPageChange).toHaveBeenCalledExactlyOnceWith(25);
    onPageChange.mockClear();
    await user.click(screen.getByRole("button", { name: "Page 2" }));
    expect(onPageChange).not.toHaveBeenCalled();
  });
});
