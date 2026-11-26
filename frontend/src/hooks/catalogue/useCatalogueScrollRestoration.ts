import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";

// Returns the user to where they were in the catalogue after viewing an
// artwork, and focuses the artwork they opened
export function useCatalogueScrollRestoration(loading: boolean) {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;

    let returnScrollY: number | undefined;
    let returnArtworkId: number | undefined;

    try {
      const savedPosition = sessionStorage.getItem("catalogue-return");

      if (savedPosition) {
        const parsed = JSON.parse(savedPosition) as {
          url?: string;
          scrollY?: number;
          artworkId?: number;
        };

        if (`${location.pathname}${location.search}` === parsed.url) {
          returnScrollY = parsed.scrollY;
          returnArtworkId = parsed.artworkId;
        }

        sessionStorage.removeItem("catalogue-return");
      }
    } catch {
      // Ignore invalid sessionStorage data and use fallback.
    }

    if (typeof returnScrollY !== "number") {
      returnScrollY = location.state?.restoreScrollY;
    }

    if (typeof returnScrollY !== "number") return;

    window.requestAnimationFrame(() => {
      if (
        typeof returnArtworkId === "number" &&
        Number.isFinite(returnArtworkId)
      ) {
        document
          .querySelector<HTMLElement>(
            `#artwork-catalogue a[data-artwork-id="${returnArtworkId}"]`,
          )
          ?.focus({ preventScroll: true });
      }
      window.scrollTo(0, returnScrollY);
    });

    if (location.state?.restoreScrollY !== undefined) {
      navigate(`${location.pathname}${location.search}`, {
        replace: true,
        state: null,
      });
    }
  }, [
    loading,
    location.key,
    location.pathname,
    location.search,
    location.state,
    navigate,
  ]);
}
