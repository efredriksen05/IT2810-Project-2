import type { ReactNode } from "react";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { ApolloProvider } from "@apollo/client/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apolloClient } from "../lib/apolloClient";
import { EMPTY_CATALOGUE_FILTERS } from "../lib/catalogueSearchParams";
import { useArtworks } from "../hooks/artwork/useArtworks";

function wrapper({ children }: { children: ReactNode }) {
  return <ApolloProvider client={apolloClient}>{children}</ApolloProvider>;
}

function artworksResponse(title: string) {
  return new Response(
    JSON.stringify({
      data: {
        artworks: {
          __typename: "ArtworkPage",
          totalCount: 1,
          artworks: [
            {
              __typename: "Artwork",
              id: title === "Monet" ? 1 : 2,
              title,
              artist_display: null,
              image_url: null,
            },
          ],
        },
      },
    }),
    { headers: { "Content-Type": "application/json" } },
  );
}

describe("useArtworks", () => {
  let resolveSecond: (() => void) | undefined;

  beforeEach(async () => {
    await apolloClient.clearStore();
    resolveSecond = undefined;
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>(async (_uri, options) => {
        const { variables } = JSON.parse(String(options?.body)) as {
          variables: { search: string };
        };
        if (variables.search === "monet") return artworksResponse("Monet");
        await new Promise<void>((resolve) => {
          resolveSecond = resolve;
        });
        return artworksResponse("Turner");
      }),
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("keeps the previous results while new filters load", async () => {
    const { result, rerender } = renderHook(
      ({ search }) =>
        useArtworks(1, 12, { ...EMPTY_CATALOGUE_FILTERS, search }),
      { wrapper, initialProps: { search: "monet" } },
    );

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.artworks.map(({ title }) => title)).toEqual([
      "Monet",
    ]);

    rerender({ search: "turner" });
    await waitFor(() => expect(resolveSecond).toBeDefined());

    expect(result.current.loading).toBe(true);
    expect(result.current.totalCount).toBe(1);
    expect(result.current.artworks.map(({ title }) => title)).toEqual([
      "Monet",
    ]);

    resolveSecond?.();
    await waitFor(() =>
      expect(result.current.artworks.map(({ title }) => title)).toEqual([
        "Turner",
      ]),
    );
  });
});
