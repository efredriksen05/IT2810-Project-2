import { useEffect, useRef, useState } from "react";
import { useMyGalleries } from "../../hooks/gallery/useMyGallery";
import { useAddArtworkToGallery } from "../../hooks/gallery/useAddArtworkToGallery";
import { useCreateGallery } from "../../hooks/gallery/useCreateGallery";

type AddToGalleryModalProps = {
  artworkId: number;
  onClose: () => void;
  onAdded?: (galleryTitle: string) => void;
};

// Dialog for saving an artwork to one of the user's galleries, or to a new
// gallery created in the same step
export default function AddToGalleryModal({
  artworkId,
  onClose,
  onAdded,
}: AddToGalleryModalProps) {
  const { galleries, isLoading, error: galleriesError } = useMyGalleries();

  const { addArtwork, adding, error: addError } = useAddArtworkToGallery();

  const { createGallery } = useCreateGallery();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [title, setTitle] = useState("");
  const [createdGalleryId, setCreatedGalleryId] = useState<string | null>(null);
  const [createError, setCreateError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  // State updates are not instant, so a ref stops a double click from
  // creating two galleries
  const submittingRef = useRef(false);

  const dialogRef = useRef<HTMLDialogElement>(null);

  // A native modal dialog keeps focus inside it and closes on Escape
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    dialog.showModal();
    return () => dialog.close();
  }, []);

  async function handleAddToGallery(galleryId: string) {
    if (adding) return;

    const updatedGallery = await addArtwork(galleryId, artworkId);
    if (!updatedGallery) return;

    onAdded?.(updatedGallery.title);
    onClose();
  }

  async function handleCreateAndAdd() {
    if (submittingRef.current || !title.trim()) return;

    submittingRef.current = true;
    setIsSubmitting(true);
    setCreateError("");

    try {
      // Reuses the gallery from an earlier attempt, so retrying after a
      // failed add does not create the same gallery twice
      let galleryId = createdGalleryId;

      if (!galleryId) {
        const gallery = await createGallery(title);
        galleryId = gallery.id;
        setCreatedGalleryId(gallery.id);
      }

      const updatedGallery = await addArtwork(galleryId, artworkId);
      if (!updatedGallery) return;

      onAdded?.(updatedGallery.title);
      onClose();
    } catch (error) {
      setCreateError(
        error instanceof Error ? error.message : "Could not create gallery",
      );
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  const errorMessage = createError || addError || galleriesError;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="add-to-gallery-title"
      // Lets the parent remove the dialog instead of the browser closing it
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-lg backdrop:bg-black/40 dark:bg-[#242321] dark:text-[#f3f0ea]"
    >
      <div className="flex items-center justify-between">
        <h2 id="add-to-gallery-title" className="font-serif text-2xl">
          Add to gallery
        </h2>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="rounded text-2xl text-gray-500 hover:text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:text-gray-300 dark:hover:text-white dark:focus-visible:outline-[#e6dfd6]"
        >
          ×
        </button>
      </div>

      {isLoading ? (
        <p className="mt-6 text-gray-500 dark:text-gray-400">
          Loading galleries...
        </p>
      ) : showCreateForm || (galleries.length === 0 && !galleriesError) ? (
        <div className="mt-6">
          <p className="text-gray-500 dark:text-gray-400">
            {createdGalleryId
              ? "Your gallery was created. Add the artwork to finish."
              : showCreateForm
                ? "Create your first gallery and add this artwork."
                : "You have not created any galleries yet."}
          </p>

          {showCreateForm ? (
            <form
              className="mt-4"
              onSubmit={(event) => {
                event.preventDefault();
                void handleCreateAndAdd();
              }}
            >
              <label htmlFor="new-gallery-title" className="mb-2 block text-sm">
                Gallery name
              </label>
              <input
                id="new-gallery-title"
                type="text"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                autoFocus
                required
                readOnly={isSubmitting || createdGalleryId !== null}
                className="w-full rounded-lg border border-gray-300 p-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:border-[#504b46] dark:bg-[#1d1c1a] dark:text-[#f3f0ea] dark:focus-visible:outline-[#e6dfd6]"
              />
              <button
                type="submit"
                disabled={!title.trim() || isSubmitting}
                className="mt-4 w-full rounded-lg bg-gray-900 px-4 py-3 text-white transition-[background-color] enabled:hover:bg-gray-700 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:bg-[#e6dfd6] dark:text-[#242321] dark:enabled:hover:bg-[#f3f0ea] dark:disabled:bg-[#35322e] dark:disabled:text-gray-400 dark:focus-visible:outline-[#e6dfd6]"
              >
                {isSubmitting
                  ? "Saving..."
                  : createdGalleryId
                    ? "Retry adding artwork"
                    : "Create gallery and add artwork"}
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setShowCreateForm(true)}
              className="mt-4 w-full rounded-lg border border-gray-200 px-4 py-3 transition-[background-color] hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:border-[#504b46] dark:hover:bg-[#35322e] dark:focus-visible:outline-[#e6dfd6]"
            >
              Create gallery
            </button>
          )}
        </div>
      ) : (
        <ul className="mt-6 flex flex-col gap-3" role="list">
          {galleries.map((gallery) => (
            <li key={gallery.id}>
              {gallery.artworkIds.includes(artworkId) ? (
                <div className="rounded-lg border border-gray-200 px-4 py-3 wrap-anywhere dark:border-[#504b46]">
                  {gallery.title}
                  <span className="mt-1 block text-sm text-gray-600 dark:text-gray-300">
                    Already added
                  </span>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={adding}
                  onClick={() => void handleAddToGallery(gallery.id)}
                  className="w-full rounded-lg border border-gray-200 px-4 py-3 text-left wrap-anywhere transition-[background-color,opacity] disabled:opacity-50 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:border-[#504b46] dark:hover:bg-[#35322e] dark:focus-visible:outline-[#e6dfd6]"
                >
                  {gallery.title}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {errorMessage && (
        <p role="alert" className="mt-4 text-sm text-red-700 dark:text-red-400">
          {errorMessage}
        </p>
      )}
    </dialog>
  );
}
