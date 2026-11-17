import { useEffect, useRef } from "react";

type DeleteGalleryDialogProps = {
  title: string;
  deleting: boolean;
  error: string;
  onCancel: () => void;
  onConfirm: () => void;
};

export default function DeleteGalleryDialog({
  title,
  deleting,
  error,
  onCancel,
  onConfirm,
}: DeleteGalleryDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    dialog.showModal();
    cancelRef.current?.focus();

    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="delete-gallery-title"
      aria-describedby="delete-gallery-description"
      aria-busy={deleting}
      onCancel={(event) => {
        event.preventDefault();

        if (!deleting) onCancel();
      }}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-xl border border-gray-300 bg-white p-6 text-gray-900 shadow-xl backdrop:bg-black/50 dark:border-[#504b46] dark:bg-[#242321] dark:text-[#e6dfd6]"
    >
      <h2 id="delete-gallery-title" className="font-serif text-2xl">
        Delete gallery?
      </h2>

      <p
        id="delete-gallery-description"
        className="mt-4 wrap-break-word text-sm leading-relaxed"
      >
        Delete “{title}”? This cannot be undone. Artworks will remain in the
        catalogue and in your other galleries.
      </p>

      {error && (
        <p role="alert" className="mt-4 text-sm text-red-700 dark:text-red-400">
          Could not delete gallery: {error}
        </p>
      )}

      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <button
          ref={cancelRef}
          type="button"
          onClick={onCancel}
          disabled={deleting}
          className="min-h-11 cursor-pointer rounded border border-gray-300 px-4 py-2 text-sm hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 disabled:opacity-50 dark:border-[#504b46] dark:hover:bg-[#302e2a] dark:focus-visible:outline-[#e6dfd6]"
        >
          Cancel
        </button>

        <button
          type="button"
          onClick={onConfirm}
          disabled={deleting}
          className="min-h-11 cursor-pointer rounded bg-red-700 px-4 py-2 text-sm text-white hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:cursor-wait disabled:opacity-50 dark:focus-visible:outline-red-400  "
        >
          {deleting ? "Deleting..." : "Delete gallery"}
        </button>
      </div>
    </dialog>
  );
}
