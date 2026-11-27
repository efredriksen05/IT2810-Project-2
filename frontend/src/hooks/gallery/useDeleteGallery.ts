import { gql, type TypedDocumentNode } from "@apollo/client";
import { useMutation } from "@apollo/client/react";
import { useState } from "react";
import { useAuthStore } from "../../store/authStore";
import { afterGalleryDeleted } from "./galleryCache";

type DeleteGalleryData = {
  deleteGallery: string;
};

type DeleteGalleryVariables = {
  galleryId: string;
};

const DELETE_GALLERY: TypedDocumentNode<
  DeleteGalleryData,
  DeleteGalleryVariables
> = gql`
  mutation DeleteGallery($galleryId: ID!) {
    deleteGallery(galleryId: $galleryId)
  }
`;

// Delete a gallery and refresh the cached gallery list
export function useDeleteGallery() {
  const token = useAuthStore((state) => state.token);
  const [error, setError] = useState("");

  const [deleteGalleryMutation, { loading: deleting }] =
    useMutation(DELETE_GALLERY);

  async function deleteGallery(galleryId: string): Promise<string | null> {
    setError("");

    try {
      if (!token) {
        throw new Error("You must be logged in");
      }

      const { data } = await deleteGalleryMutation({
        ...afterGalleryDeleted(galleryId),
        variables: { galleryId },
      });

      if (!data?.deleteGallery) {
        throw new Error("Could not delete gallery");
      }

      return data.deleteGallery;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete gallery");
      return null;
    }
  }

  return { deleteGallery, deleting, error };
}
