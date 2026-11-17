import { useEffect, useRef } from "react";

// Handles scrolling triggered by catalogue pagination and the hero action.
export function useCatalogueScroll(page: number, loading: boolean) {
  const shouldScrollToPageRef = useRef(false);

  // Align the catalogue content with the viewport after loading. Measure from
  // the section so sticky toolbar positioning cannot affect the destination.
  useEffect(() => {
    if (!shouldScrollToPageRef.current || loading) return;

    const frame = window.requestAnimationFrame(() => {
      const catalogue = document.getElementById("artwork-catalogue");
      if (!catalogue) return;

      shouldScrollToPageRef.current = false;
      catalogue.focus({ preventScroll: true });
      const desktop = window.matchMedia("(min-width: 1024px)").matches;
      const paddingTop =
        Number.parseFloat(window.getComputedStyle(catalogue).paddingTop) || 0;
      const navbarHeight = desktop
        ? 0
        : (document.getElementById("catalogue-navbar")?.offsetHeight ?? 0);
      const top =
        window.scrollY +
        catalogue.getBoundingClientRect().top +
        paddingTop -
        navbarHeight;
      window.scrollTo({
        top,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
      });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [page, loading]);

  function handleExploreArtworks() {
    const targetId = window.matchMedia("(min-width: 1024px)").matches
      ? "catalogue-controls"
      : "artwork-catalogue";
    const target = document.getElementById(targetId);
    if (!target) return;

    target.focus({ preventScroll: true });
    target.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
      block: "start",
    });
  }

  function requestPageScroll() {
    shouldScrollToPageRef.current = true;
  }

  return { requestPageScroll, handleExploreArtworks };
}
