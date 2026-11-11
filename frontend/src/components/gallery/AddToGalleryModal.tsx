import { useState } from "react";
import { useMyGalleries } from "../../hooks/gallery/useMyGallery";
import { useAddArtworkToGallery } from "../../hooks/gallery/useAddArtworkToGallery";

type AddToGalleryModalProps = {
  artworkId: number;
  onClose: () => void;
};

export default function AddToGalleryModal({
  artworkId,
  onClose,
}: AddToGalleryModalProps) {
  const { galleries, isLoading, error: galleriesError } = useMyGalleries();

  const { addArtwork, adding, error: addError } = useAddArtworkToGallery();

  const [message, setMessage] = useState("");

  async function handleAddToGallery(galleryId: string) {
    if (adding) return;

    setMessage("");

    const updatedGallery = await addArtwork(galleryId, artworkId);

    if (updatedGallery) {
      onClose();
    } else {
      setMessage("Could not add artwork to gallery");
    }
  }

  const errorMessage = message || addError || galleriesError;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-to-gallery-title"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-lg dark:bg-[#242321] dark:text-[#f3f0ea]"
      >
        <div className="flex items-center justify-between">
          <h2 id="add-to-gallery-title" className="font-serif text-2xl">
            Add to gallery
          </h2>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-2xl text-gray-500 hover:text-black dark:text-gray-300 dark:hover:text-white"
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
          <div className="mt-6 flex flex-col gap-3">
            {galleries.map((gallery) => (
              <button
                key={gallery.id}
                type="button"
                disabled={adding}
                onClick={() => void handleAddToGallery(gallery.id)}
                className="rounded-lg border border-gray-200 px-4 py-3 text-left wrap-anywhere transition disabled:opacity-50 hover:bg-gray-100 dark:border-[#504b46] dark:hover:bg-[#35322e]"
              >
                {gallery.title}
              </button>
            ))}
          </div>
        )}
        {errorMessage && (
          <p role="alert" className="mt-4 text-sm text-red-600">
            {errorMessage}
          </p>
        )}
      </div>
    </div>
  );
}
