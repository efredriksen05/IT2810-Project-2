import { useEffect, type RefObject } from "react";

// Moves focus to an element, usually the page heading, once the page has
// loaded, unless something else already has focus. Headings are not
// interactive, so they hide the focus ring with focus:outline-none.
export function useFocusOnLoad(
  ref: RefObject<HTMLElement | null>,
  ready = true,
) {
  useEffect(() => {
    if (!ready || document.activeElement !== document.body) return;

    ref.current?.focus({ preventScroll: true });
  }, [ref, ready]);
}
