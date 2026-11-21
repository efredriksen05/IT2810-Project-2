export function getAuthReturnDestination(state: unknown) {
  const fallback = { pathname: "/profile", state: undefined };

  if (!state || typeof state !== "object") return fallback;

  const pending = state as {
    pendingArtworkId?: unknown;
    returnToCatalogue?: unknown;
    from?: unknown;
    showFilters?: unknown;
  };

  const artworkId = pending.pendingArtworkId;

  if (
    typeof artworkId !== "number" ||
    !Number.isSafeInteger(artworkId) ||
    artworkId <= 0 ||
    artworkId > 2147483647
  ) {
    return fallback;
  }

  const from =
    typeof pending.from === "string" &&
    pending.from.startsWith("/") &&
    !pending.from.startsWith("//") &&
    !/[\\\s]/.test(pending.from)
      ? pending.from
      : "/";

  if (
    pending.returnToCatalogue === true &&
    (from === "/" || from.startsWith("/?") || from.startsWith("/#"))
  ) {
    return {
      pathname: from,
      state: {
        pendingArtworkId: artworkId,
        openGallery: true,
        showFilters: pending.showFilters === true,
      },
    };
  }

  return {
    pathname: `/artworks/${artworkId}`,
    state: {
      openGallery: true,
      from,
      showFilters: pending.showFilters === true,
    },
  };
}
