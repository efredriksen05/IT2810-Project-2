import { useEffect, useId, useRef } from "react";
import TestAccountButton from "./auth/TestAccountButton";

type LoginRequiredDialogProps = {
  onClose: () => void;
  onLogin: () => void;
  onLoggedIn: () => void;
};

export default function LoginRequiredDialog({
  onClose,
  onLogin,
  onLoggedIn,
}: LoginRequiredDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-lg backdrop:bg-black/40 dark:bg-[#242321] dark:text-[#f3f0ea]"
    >
      <div className="flex items-start justify-between gap-4">
        <h2 id={titleId} className="font-serif text-2xl">
          Save artwork to a gallery
        </h2>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="grid size-11 shrink-0 place-items-center rounded text-2xl text-gray-500 hover:text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:text-gray-300 dark:hover:text-white dark:focus-visible:outline-[#e6dfd6]"
        >
          ×
        </button>
      </div>

      <p id={descriptionId} className="mt-4 text-gray-600 dark:text-gray-300">
        Log in to save this artwork to your personal galleries.
      </p>

      <button
        type="button"
        onClick={onLogin}
        className="mt-6 w-full rounded-lg bg-gray-900 px-4 py-3 text-white transition-[background-color] hover:bg-gray-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:bg-[#e6dfd6] dark:text-[#242321] dark:hover:bg-[#f3f0ea] dark:focus-visible:outline-[#e6dfd6]"
      >
        Log in
      </button>

      <TestAccountButton onLoggedIn={onLoggedIn} className="mt-3" />
    </dialog>
  );
}
