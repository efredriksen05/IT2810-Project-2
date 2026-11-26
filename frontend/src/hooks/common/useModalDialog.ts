import { useEffect, useRef, type RefObject } from "react";

// Opens a <dialog> as a modal while the component is shown. Focus starts on
// initialFocus if given, and goes back to the element that opened the dialog
// when it closes, so keyboard users continue where they were.
export function useModalDialog(initialFocus?: RefObject<HTMLElement | null>) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const opener = document.activeElement;
    dialog.showModal();
    initialFocus?.current?.focus();

    return () => {
      dialog.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, [initialFocus]);

  return dialogRef;
}
