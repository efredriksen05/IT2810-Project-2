import type { ReactNode } from "react";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { ApolloProvider } from "@apollo/client/react";
import { gql } from "@apollo/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apolloClient } from "../lib/apolloClient";
import { useAuthStore } from "../store/authStore";
import { useMyGalleries } from "../hooks/gallery/useMyGallery";
import { useProfileGalleries } from "../hooks/gallery/useProfileGalleries";
import { GET_PROFILE_GALLERIES } from "../hooks/gallery/galleryQueries";
import { useGallery } from "../hooks/gallery/useGallery";
import { useCreateGallery } from "../hooks/gallery/useCreateGallery";
import { useAddArtworkToGallery } from "../hooks/gallery/useAddArtworkToGallery";
import { useRemoveArtworkFromGallery } from "../hooks/gallery/useRemoveArtworkFromGallery";
import { useRenameGalleryMutation } from "../hooks/gallery/useRenameGalleryMutation";
import { useDeleteGallery } from "../hooks/gallery/useDeleteGallery";

const PAGE = gql`
  query CachedGalleryPage($offset: Int!) {
    gallery(id: "gallery", limit: 12, offset: $offset) {
      id
      title
      totalCount
      artworks {
        id
        title
        artist_display
        image_url
      }
    }
  }
`;

function wrapper({ children }: { children: ReactNode }) {
  return <ApolloProvider client={apolloClient}>{children}</ApolloProvider>;
}

describe("Apollo gallery mutation cache handling", () => {
  let mutated: boolean;
  let operations: string[];
  const gallery = () => ({
    __typename: "Gallery",
    id: "gallery",
    userId: "alice",
    title: mutated ? "Updated" : "Original",
    artworkIds: mutated ? [2] : [1],
  });
  const page = () => ({
    __typename: "GalleryPage",
    id: "gallery",
    title: gallery().title,
    totalCount: 1,
    artworks: [
      {
        __typename: "Artwork",
        id: mutated ? 2 : 1,
        title: mutated ? "New artwork" : "Old artwork",
        artist_display: null,
        image_url: null,
      },
    ],
  });
  const previewPage = () => {
    const galleries =
      mutated && operations.includes("DeleteGallery")
        ? []
        : [
            {
              __typename: "GalleryPreview",
              id: "gallery",
              title: gallery().title,
              artworkCount: 1,
              coverImageUrls: [mutated ? "new.webp" : "old.webp"],
            },
          ];
    return {
      __typename: "ProfileGalleriesPage",
      galleries,
      totalCount: galleries.length,
    };
  };

  beforeEach(async () => {
    await apolloClient.clearStore();
    useAuthStore
      .getState()
      .setAuth({ id: "alice", username: "Alice" }, "token");
    mutated = false;
    operations = [];
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>(async (_uri, options) => {
        const { operationName } = JSON.parse(String(options?.body)) as {
          operationName: string;
        };
        operations.push(operationName);
        let data;
        if (operationName === "GetMyGalleries")
          data = {
            myGalleries:
              mutated && operations.includes("DeleteGallery")
                ? []
                : [gallery()],
          };
        else if (operationName === "GetProfileGalleries")
          data = { profileGalleries: previewPage() };
        else if (operationName === "GetGallery") {
          if (operations.includes("DeleteGallery")) {
            throw new Error("Deleted gallery refetch failed");
          }
          data = { gallery: page() };
        } else {
          mutated = true;
          const fields: Record<string, string> = {
            CreateGallery: "createGallery",
            AddArtworkToGallery: "addArtworkToGallery",
            RemoveArtwork: "removeArtworkFromGallery",
            RenameGallery: "renameGallery",
            DeleteGallery: "deleteGallery",
          };
          if (!fields[operationName])
            throw new Error(`Unexpected operation ${operationName}`);
          data = {
            [fields[operationName]]:
              operationName === "DeleteGallery" ? "gallery" : gallery(),
          };
        }
        return new Response(JSON.stringify({ data }), {
          headers: { "Content-Type": "application/json" },
        });
      }),
    );
  });

  afterEach(async () => {
    cleanup();
    await apolloClient.clearStore();
    useAuthStore.getState().logout();
    sessionStorage.clear();
    vi.unstubAllGlobals();
  });

  it.each(["create", "add", "remove", "rename", "delete"] as const)(
    "refreshes or invalidates cached queries after %s",
    async (mutation) => {
      // Keep the list active so refetchQueries must refresh real cached results.
      const list = renderHook(() => useMyGalleries(), { wrapper });
      await waitFor(() =>
        expect(list.result.current.galleries[0]?.title).toBe("Original"),
      );
      const overview = renderHook(() => useProfileGalleries(), { wrapper });
      await waitFor(() =>
        expect(overview.result.current.galleries[0]?.coverImageUrls).toEqual([
          "old.webp",
        ]),
      );
      const otherProfilePage = {
        query: GET_PROFILE_GALLERIES,
        variables: { limit: 12, offset: 12 },
      };
      apolloClient.writeQuery({
        ...otherProfilePage,
        data: { profileGalleries: previewPage() },
      });

      // Cache multiple inactive pages to catch stale data when navigating back.
      for (const offset of [12, 24]) {
        apolloClient.writeQuery({
          query: PAGE,
          variables: { offset },
          data: { gallery: page() },
        });
      }

      const detail =
        mutation !== "create"
          ? renderHook(() => useGallery("gallery", 1), { wrapper })
          : null;
      if (detail)
        await waitFor(() =>
          expect(detail.result.current.gallery?.title).toBe("Original"),
        );

      const mutations = renderHook(
        () => ({
          create: useCreateGallery(),
          add: useAddArtworkToGallery(),
          remove: useRemoveArtworkFromGallery(),
          rename: useRenameGalleryMutation(),
          delete: useDeleteGallery(),
        }),
        { wrapper },
      );

      await act(async () => {
        const hooks = mutations.result.current;
        let result;
        if (mutation === "create")
          result = await hooks.create.createGallery("Updated");
        if (mutation === "add")
          result = await hooks.add.addArtwork("gallery", 2);
        if (mutation === "remove")
          result = await hooks.remove.removeArtwork("gallery", 1);
        if (mutation === "rename")
          result = await hooks.rename.renameGallery("gallery", "Updated");
        if (mutation === "delete")
          result = await hooks.delete.deleteGallery("gallery");
        expect(result).not.toBeNull();
      });

      await waitFor(() =>
        expect(list.result.current.galleries).toEqual(
          mutation === "delete" ? [] : [gallery()],
        ),
      );
      expect(
        operations.filter((name) => name === "GetMyGalleries"),
      ).toHaveLength(2);
      await waitFor(() =>
        expect(overview.result.current.galleries).toEqual(
          previewPage().galleries,
        ),
      );
      expect(apolloClient.readQuery(otherProfilePage)).toBeNull();
      if (mutation === "delete") {
        expect(operations.filter((name) => name === "GetGallery")).toHaveLength(
          1,
        );
        expect(mutations.result.current.delete.error).toBe("");
      } else if (detail) {
        await waitFor(() =>
          expect(detail.result.current.gallery?.artworks[0]?.title).toBe(
            "New artwork",
          ),
        );
        expect(operations.filter((name) => name === "GetGallery")).toHaveLength(
          2,
        );
      }
      if (mutation !== "create") {
        for (const offset of [12, 24]) {
          expect(
            apolloClient.readQuery({ query: PAGE, variables: { offset } }),
          ).toBeNull();
        }
      }
    },
  );

  it("calculates profile pages from the total count and the page size", async () => {
    apolloClient.writeQuery({
      query: GET_PROFILE_GALLERIES,
      variables: { limit: 12, offset: 0 },
      data: { profileGalleries: { ...previewPage(), totalCount: 30 } },
    });

    const overview = renderHook(() => useProfileGalleries(), { wrapper });
    await waitFor(() => expect(overview.result.current.totalPages).toBe(3));
  });

  it("fetches the gallery list again after deleting while the list is not shown", async () => {
    // Cache the list and close it, like leaving the profile for a gallery page
    const list = renderHook(() => useMyGalleries(), { wrapper });
    await waitFor(() =>
      expect(list.result.current.galleries[0]?.title).toBe("Original"),
    );
    list.unmount();
    await waitFor(() =>
      expect(apolloClient.getObservableQueries("all").size).toBe(0),
    );

    const deletion = renderHook(() => useDeleteGallery(), { wrapper });
    await act(async () => {
      expect(
        await deletion.result.current.deleteGallery("gallery"),
      ).not.toBeNull();
    });

    // Opening the list again must not show the deleted gallery from the cache
    const reopened = renderHook(() => useMyGalleries(), { wrapper });
    await waitFor(() => expect(reopened.result.current.isLoading).toBe(false));
    expect(reopened.result.current.galleries).toEqual([]);
    expect(operations.filter((name) => name === "GetMyGalleries")).toHaveLength(
      2,
    );
  });
});
