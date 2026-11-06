type PaginationProps = {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
};

export default function Pagination({
  page,
  totalPages,
  onPageChange,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <nav
      className="my-8 flex items-center justify-center gap-5"
      aria-label="Artwork pagination"
    >
      <button
        type="button"
        onClick={() => onPageChange(page - 1)}
        disabled={page === 1}
        className="cursor-pointer rounded border border-gray-300 bg-white px-4 py-2 text-gray-900 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#504b46] dark:bg-[#242321] dark:text-gray-100 dark:hover:bg-[#35322e]"
      >
        Previous
      </button>

      <span className="text-sm text-gray-700 dark:text-gray-300">
        Page {page} of {totalPages}
      </span>

      <button
        type="button"
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
        className="cursor-pointer rounded border border-gray-300 bg-white px-4 py-2 text-gray-900 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#504b46] dark:bg-[#242321] dark:text-gray-100 dark:hover:bg-[#35322e]"
      >
        Next
      </button>
    </nav>
  );
}
