import { useState } from "react";
import { useAuthStore } from "../../store/authStore";

type DeleteGalleryResponse = {
  data?: {
    deleteGallery: string;
  };
  errors?: { message: string }[];
};

export function useDeleteGallery() {
  const token = useAuthStore((state) => state.token);

  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  async function deleteGallery(galleryId: string): Promise<string | null> {
    setDeleting(true);
    setError("");

    try {
      if (!token) {
        throw new Error("You must be logged in");
      }

      const response = await fetch(`${import.meta.env.BASE_URL}graphql`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          query: `
            mutation DeleteGallery($galleryId: ID!) {
              deleteGallery(galleryId: $galleryId)
            }
          `,
          variables: { galleryId },
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const result = (await response.json()) as DeleteGalleryResponse;

      if (result.errors?.length) {
        throw new Error(result.errors[0].message);
      }

      if (!result.data?.deleteGallery) {
        throw new Error("Could not delete gallery");
      }

      return result.data.deleteGallery;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete gallery");
      return null;
    } finally {
      setDeleting(false);
    }
  }

  return { deleteGallery, deleting, error };
}
