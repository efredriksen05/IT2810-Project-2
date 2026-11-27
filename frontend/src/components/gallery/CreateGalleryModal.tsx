import { LucideX } from "lucide-react";
import { useState, useRef, type SubmitEvent } from "react";
import { useModalDialog } from "../../hooks/common/useModalDialog";
import { useCreateGallery } from "../../hooks/gallery/useCreateGallery";

type CreateGalleryModalProps = {
  onClose: () => void;
};

export default function CreateGalleryModal({
  onClose,
}: CreateGalleryModalProps) {
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");

  const { createGallery, isCreating } = useCreateGallery();
  const inputRef = useRef<HTMLInputElement>(null);

  const dialogRef = useModalDialog(inputRef);

  async function handleCreateGallery(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim() || isCreating) return;

    setError("");

    try {
      await createGallery(title);

      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="create-gallery-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="relative m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-2xl bg-white p-6 text-center sm:p-8 shadow-xl backdrop:bg-black/50 dark:bg-surface-dark dark:text-foreground-dark"
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute right-4 top-4 grid size-11 cursor-pointer place-items-center rounded sm:right-6 sm:top-6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-accent-dark"
        aria-label="Close"
      >
        <LucideX size={28} />
      </button>

      <h2 id="create-gallery-title" className="px-10 text-3xl font-light">
        Create a new gallery
      </h2>

      {/* A sketch of a gallery cover. It scales with the dialog width. */}
      <div
        aria-hidden="true"
        className="mx-auto mt-8 grid aspect-2/1 w-full max-w-80 grid-cols-2 grid-rows-2"
      >
        <div className="row-span-2 rounded-l-lg border-2 border-white bg-gray-300 dark:border-surface-dark"></div>
        <div className="rounded-tr-lg border-2 border-white bg-gray-300 dark:border-surface-dark"></div>
        <div className="rounded-br-lg border-2 border-white bg-gray-300 dark:border-surface-dark"></div>
      </div>
      {/* A form, so Enter in the field creates the gallery */}
      <form onSubmit={handleCreateGallery} className="mt-8 text-left">
        <label htmlFor="gallery-title" className="mb-2 block text-sm">
          Gallery name
        </label>
        <input
          id="gallery-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="For example Landscapes"
          ref={inputRef}
          className="w-full rounded-lg border border-input-border-light p-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-accent-dark dark:border-input-border-dark dark:bg-[#1d1c1a] dark:text-foreground-dark dark:placeholder:text-gray-400"
        />
        <button
          type="submit"
          disabled={!title.trim() || isCreating}
          className="mt-6 h-14 w-full rounded-full bg-gray-900 text-xl text-white transition-[background-color] enabled:hover:bg-gray-700 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:bg-accent-dark dark:text-foreground-on-accent dark:enabled:hover:bg-foreground-dark dark:disabled:bg-surface-active-dark dark:disabled:text-gray-400 dark:focus-visible:outline-accent-dark"
        >
          {isCreating ? "Creating..." : "Create"}
        </button>
      </form>
      {error && (
        <p role="alert" className="mt-4 text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </dialog>
  );
}
