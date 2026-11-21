import { describe, expect, it } from "vitest";
import { getAuthReturnDestination } from "../lib/authReturn";

describe("authentication return destination", () => {
  it("returns catalogue actions to the same search and filters", () => {
    const destination = getAuthReturnDestination({
      pendingArtworkId: 123,
      returnToCatalogue: true,
      from: "/?search=flowers&country=Japan&page=2",
      showFilters: true,
    });

    expect(destination).toEqual({
      pathname: "/?search=flowers&country=Japan&page=2",
      state: {
        pendingArtworkId: 123,
        openGallery: true,
        showFilters: true,
      },
    });
  });

  it("returns detail-page actions to the selected artwork", () => {
    const destination = getAuthReturnDestination({
      pendingArtworkId: 123,
      from: "/?search=flowers",
      showFilters: true,
    });

    expect(destination).toEqual({
      pathname: "/artworks/123",
      state: {
        openGallery: true,
        from: "/?search=flowers",
        showFilters: true,
      },
    });
  });

  it.each([
    undefined,
    null,
    {},
    { pendingArtworkId: "123" },
    { pendingArtworkId: -1 },
    { pendingArtworkId: 1.5 },
    { pendingArtworkId: 2147483648 },
  ])("uses the profile when no valid artwork is pending: %j", (state) => {
    expect(getAuthReturnDestination(state)).toEqual({
      pathname: "/profile",
      state: undefined,
    });
  });

  it.each([
    "https://example.com",
    "//example.com",
    "/\\example.com",
    "/\n/example.com",
  ])("replaces an unsafe catalogue return address: %j", (from) => {
    const destination = getAuthReturnDestination({
      pendingArtworkId: 123,
      returnToCatalogue: true,
      from,
    });

    expect(destination.pathname).toBe("/");
    expect(destination.state?.openGallery).toBe(true);
  });
});
