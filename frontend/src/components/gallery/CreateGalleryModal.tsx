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
      className="relative m-auto h-3/4 w-3/4 overflow-y-auto rounded-2xl bg-white p-8 text-center shadow-xl backdrop:bg-black/50 dark:bg-[#242321] dark:text-[#f3f0ea]"
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute right-6 top-6 cursor-pointer rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-[#e6dfd6]"
        aria-label="Close"
      >
        <LucideX size={28} />
      </button>

      <h2 id="create-gallery-title" className="text-3xl font-light">
        Create a new gallery
      </h2>

      <div
        aria-hidden="true"
        className="illustration flex items-center justify-center mt-10"
      >
        <div className="right h-40 w-40 bg-gray-300 border-2 border-white rounded-tl-lg rounded-bl-lg"></div>
        <div className="left">
          <div className="h-20 w-40 bg-gray-300 border-2 border-white rounded-tr-lg"></div>
          <div className="h-20 w-40 bg-gray-300 border-2 border-white rounded-br-lg"></div>
        </div>
      </div>
      {/* A form, so Enter in the field creates the gallery */}
      <form onSubmit={handleCreateGallery} className="mt-10 text-left">
        <label htmlFor="gallery-title" className="mb-2 block text-sm">
          Gallery name
        </label>
        <input
          id="gallery-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="For example Favourite landscapes"
          ref={inputRef}
          className="w-full rounded-lg border border-gray-300 p-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-[#e6dfd6] dark:border-[#504b46] dark:bg-[#1d1c1a] dark:text-[#f3f0ea] dark:placeholder:text-gray-400"
        />
        <button
          type="submit"
          disabled={!title.trim() || isCreating}
          className="mt-10 h-15 w-full rounded-full bg-gray-900 text-xl text-white transition-[background-color] enabled:hover:bg-gray-700 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:bg-[#e6dfd6] dark:text-[#242321] dark:enabled:hover:bg-[#f3f0ea] dark:disabled:bg-[#35322e] dark:disabled:text-gray-400 dark:focus-visible:outline-[#e6dfd6]"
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
