import { useState, useEffect, useRef } from "react";
import { useMyGalleries } from "../../hooks/gallery/useMyGallery";
import { useAddArtworkToGallery } from "../../hooks/gallery/useAddArtworkToGallery";

type AddToGalleryModalProps = {
  artworkId: number;
  onClose: () => void;
  onAdded?: (galleryTitle: string) => void;
};

export default function AddToGalleryModal({
  artworkId,
  onClose,
  onAdded,
}: AddToGalleryModalProps) {
  const { galleries, isLoading, error: galleriesError } = useMyGalleries();

  const { addArtwork, adding, error: addError } = useAddArtworkToGallery();

  const [message, setMessage] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    dialog.showModal();
    return () => dialog.close();
  }, []);

  async function handleAddToGallery(galleryId: string) {
    if (adding) return;

    setMessage("");

    const updatedGallery = await addArtwork(galleryId, artworkId);

    if (updatedGallery) {
      onAdded?.(updatedGallery.title);
      onClose();
    } else {
      setMessage("Could not add artwork to gallery");
    }
  }

  const errorMessage = message || addError || galleriesError;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="add-to-gallery-title"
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
      ) : galleries.length === 0 && !galleriesError ? (
        <p className="mt-6 text-gray-500 dark:text-gray-400">
          You have not created any galleries yet.
        </p>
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
        <p role="alert" className="mt-4 text-sm text-red-600">
          {errorMessage}
        </p>
      )}
    </dialog>
  );
}
