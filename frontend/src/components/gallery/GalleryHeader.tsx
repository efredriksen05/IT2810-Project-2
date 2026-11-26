import type { Ref } from "react";
import { Pencil, Trash2 } from "lucide-react";

type GalleryHeaderProps = {
  headingRef?: Ref<HTMLHeadingElement>;
  title: string;
  totalCount: number;
  isEditing: boolean;
  isRenaming: boolean;
  titleInput: string;
  renaming: boolean;
  renameError: string;
  onTitleChange: (value: string) => void;
  onToggleEditing: () => void;
  onStartRenaming: (title: string) => void;
  onCancelRenaming: () => void;
  onRename: () => void;
  onDelete: () => void;
  deleteDisabled: boolean;
};

// Displays gallery details and controls for editing the gallery name
export default function GalleryHeader({
  headingRef,
  title,
  totalCount,
  isEditing,
  isRenaming,
  titleInput,
  renaming,
  renameError,
  onTitleChange,
  onToggleEditing,
  onStartRenaming,
  onCancelRenaming,
  onRename,
  onDelete,
  deleteDisabled,
}: GalleryHeaderProps) {
  return (
    <header className="mb-8 flex flex-col gap-3 border-b border-gray-300 pb-6 dark:border-border-dark sm:flex-row sm:items-end sm:justify-between sm:gap-8">
      <div className="min-w-0 flex-1">
        {isRenaming ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              onRename();
            }}
            // Escape cancels the rename, but not while it is being saved
            onKeyDown={(event) => {
              if (event.key === "Escape" && !renaming) {
                event.preventDefault();
                onCancelRenaming();
              }
            }}
            className="flex max-w-xl flex-wrap items-center gap-3"
          >
            <label htmlFor="gallery-title" className="sr-only">
              Gallery name
            </label>

            {/* Focuses the field as soon as renaming starts */}
            <input
              ref={(input) => input?.focus()}
              id="gallery-title"
              name="title"
              type="text"
              value={titleInput}
              onChange={(event) => onTitleChange(event.target.value)}
              required
              disabled={renaming}
              className="min-h-11 w-full rounded border border-input-border-light bg-white px-3 py-2 font-serif text-3xl text-gray-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-accent-dark disabled:opacity-50 dark:border-input-border-dark dark:bg-surface-dark dark:text-accent-dark sm:text-4xl"
            />

            <button
              type="submit"
              disabled={renaming || !titleInput.trim()}
              className="min-h-11 cursor-pointer rounded border border-gray-300 px-4 py-2 text-sm hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-accent-dark disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-surface-hover-dark"
            >
              {renaming ? "Saving..." : "Save"}
            </button>

            <button
              type="button"
              onClick={onCancelRenaming}
              disabled={renaming}
              className="min-h-11 cursor-pointer rounded border border-gray-300 px-4 py-2 text-sm hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-accent-dark disabled:opacity-50 dark:hover:bg-surface-hover-dark"
            >
              Cancel
            </button>
          </form>
        ) : (
          <div className="sm:flex sm:items-center sm:gap-3">
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="inline min-w-0 wrap-break-word font-serif text-4xl font-normal leading-tight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-accent-dark sm:text-5xl"
            >
              {title}
            </h1>

            {/* Rename and delete are only offered in edit mode */}
            {isEditing && (
              <span className="ml-3 inline-flex shrink-0 items-center gap-2 align-middle sm:ml-0">
                <button
                  type="button"
                  onClick={() => onStartRenaming(title)}
                  aria-label="Rename gallery"
                  title="Rename gallery"
                  className="inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-gray-600 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-accent-dark dark:text-gray-300 dark:hover:bg-surface-hover-dark"
                >
                  <Pencil size={20} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onDelete}
                  disabled={deleteDisabled}
                  aria-label="Delete gallery"
                  title="Delete gallery"
                  className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border border-gray-300 bg-white text-gray-600 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:cursor-not-allowed disabled:opacity-50 dark:border-border-dark dark:bg-surface-dark dark:text-accent-dark dark:hover:border-red-800 dark:hover:bg-red-950 dark:hover:text-red-300 dark:focus-visible:outline-red-400"
                >
                  <Trash2 size={18} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </span>
            )}
          </div>
        )}

        {isRenaming && renameError && (
          <p
            role="alert"
            className="mt-3 text-sm text-red-700 dark:text-red-400"
          >
            Could not rename gallery: {renameError}
          </p>
        )}
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-4">
        <p className="shrink-0 text-sm text-gray-600 dark:text-gray-300 sm:pb-1 sm:text-base">
          {totalCount} {totalCount === 1 ? "artwork" : "artworks"}
        </p>

        <button
          type="button"
          onClick={onToggleEditing}
          disabled={renaming}
          aria-pressed={isEditing}
          className="min-h-11 cursor-pointer rounded border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-accent-dark dark:border-border-dark dark:text-accent-dark dark:hover:bg-surface-hover-dark"
        >
          {isEditing ? "Done" : "Edit gallery"}
        </button>
      </div>
    </header>
  );
}
