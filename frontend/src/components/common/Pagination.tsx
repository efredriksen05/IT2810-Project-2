import { ChevronLeft, ChevronRight } from "lucide-react";

type PaginationProps = {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  label?: string;
};

// Picks which page numbers to show. Five or fewer pages are all shown. With
// more, the first and last pages are always shown, plus the pages around the
// current one, so the list stays short on mobile.
function visiblePages(page: number, totalPages: number): number[] {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }
  if (page <= 2 || page >= totalPages - 1) {
    return [1, 2, totalPages - 1, totalPages];
  }
  return [...new Set([1, page - 1, page, page + 1, totalPages])].sort(
    (a, b) => a - b,
  );
}

export default function Pagination({
  page,
  totalPages,
  onPageChange,
  label = "Artwork pagination",
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const pages = visiblePages(page, totalPages);
  const arrowClass =
    "grid size-8 shrink-0 cursor-pointer place-items-center rounded-full bg-[#6f6f6f] text-white transition-colors hover:bg-[#5f5f5f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground-secondary-light disabled:cursor-not-allowed disabled:opacity-40 sm:size-10 dark:bg-border-dark dark:hover:bg-[#625c55] dark:focus-visible:outline-accent-dark";

  return (
    <nav
      className="my-8 flex items-center justify-center gap-2 sm:gap-4"
      aria-label={label}
    >
      <button
        type="button"
        aria-label="Previous"
        onClick={() => onPageChange(page - 1)}
        disabled={page === 1}
        className={arrowClass}
      >
        <ChevronLeft size={22} strokeWidth={1.75} aria-hidden="true" />
      </button>

      <ul className="m-0 flex list-none items-center rounded-full bg-[#f6f6f6] p-1 text-sm text-[#6f6f6f] sm:gap-2 sm:px-3 sm:py-1.5 sm:text-lg dark:bg-surface-dark dark:text-[#c0b5aa]">
        {pages.map((number, index) => (
          <li key={number} className="flex items-center">
            {index > 0 && number - pages[index - 1] > 1 && (
              <span
                aria-hidden="true"
                className="grid h-8 w-4 place-items-center sm:h-10 sm:w-6"
              >
                ...
              </span>
            )}
            <button
              type="button"
              aria-label={`Page ${number}`}
              aria-current={number === page ? "page" : undefined}
              onClick={() => {
                if (number !== page) onPageChange(number);
              }}
              className={`grid h-8 min-w-7 cursor-pointer place-items-center rounded-full border px-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground-secondary-light sm:h-10 sm:min-w-12 dark:focus-visible:outline-accent-dark ${number === page ? "border-[#808080] text-foreground-secondary-light dark:border-[#c0b5aa] dark:text-foreground-dark" : "border-transparent hover:bg-white hover:text-foreground-secondary-light dark:hover:bg-surface-active-dark dark:hover:text-foreground-dark"}`}
            >
              {number}
            </button>
          </li>
        ))}
      </ul>

      <button
        type="button"
        aria-label="Next"
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
        className={arrowClass}
      >
        <ChevronRight size={22} strokeWidth={1.75} aria-hidden="true" />
      </button>
      {/* Tells screen reader users which page they moved to */}
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        Page {page} of {totalPages}
      </span>
    </nav>
  );
}
