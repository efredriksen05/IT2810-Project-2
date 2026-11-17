import { gql, type TypedDocumentNode } from "@apollo/client";
import { useMutation } from "@apollo/client/react";
import { useState } from "react";
import { useAuthStore } from "../../store/authStore";
import type { Gallery } from "../../types/Gallery";

type RenameGalleryData = {
  renameGallery: Gallery;
};

type RenameGalleryVariables = {
  galleryId: string;
  title: string;
};

const RENAME_GALLERY: TypedDocumentNode<
  RenameGalleryData,
  RenameGalleryVariables
> = gql`
  mutation RenameGallery($galleryId: ID!, $title: String!) {
    renameGallery(galleryId: $galleryId, title: $title) {
      id
      userId
      title
      artworkIds
    }
  }
`;

// Rename a gallery and refresh the cached gallery list
export function useRenameGalleryMutation() {
  const token = useAuthStore((state) => state.token);
  const [error, setError] = useState("");

  const [renameGalleryMutation, { loading: renaming }] = useMutation(
    RENAME_GALLERY,
    {
      refetchQueries: ["GetMyGalleries", "GetGallery"],
      awaitRefetchQueries: true,

      update(cache) {
        // Invalidate cached gallery details, including inactive queries.
        cache.evict({
          id: "ROOT_QUERY",
          fieldName: "gallery",
        });

        cache.gc();
      },
    },
  );

  async function renameGallery(
    galleryId: string,
    title: string,
  ): Promise<Gallery | null> {
    setError("");

    try {
      if (!token) {
        throw new Error("You must be logged in");
      }

      const { data } = await renameGalleryMutation({
        variables: { galleryId, title },
      });

      if (!data?.renameGallery) {
        throw new Error("Could not rename gallery");
      }
      return data.renameGallery;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not rename gallery");
      return null;
    }
  }

  return { renameGallery, renaming, error };
}
