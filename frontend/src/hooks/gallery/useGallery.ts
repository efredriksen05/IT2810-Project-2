import { useEffect, useState } from "react";
import type { GalleryPage } from "../../types/Gallery";
import { useAuthStore } from "../../store/authStore";

type GalleryResponse = {
  data?: {
    gallery: GalleryPage | null;
  };
  errors?: { message: string }[];
};

export function useGallery(
  id: string,
  page: number,
  pageSize = 12,
  refreshKey = 0,
) {
  const token = useAuthStore((state) => state.token);

  const [gallery, setGallery] = useState<GalleryPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function fetchGallery() {
      setLoading(true);
      setError("");
      setGallery(null);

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
          signal: controller.signal,
          body: JSON.stringify({
            query: `
              query GetGallery($id: ID!, $limit: Int!, $offset: Int!) {
                gallery(id: $id, limit: $limit, offset: $offset) {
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
            `,
            variables: {
              id,
              limit: pageSize,
              offset: (page - 1) * pageSize,
            },
          }),
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const result = (await response.json()) as GalleryResponse;

        if (result.errors?.length) {
          throw new Error(result.errors[0].message);
        }

        if (!result.data) {
          throw new Error("Could not load gallery");
        }

        if (!controller.signal.aborted) {
          setGallery(result.data.gallery);
        }
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(err instanceof Error ? err.message : "Could not load gallery");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void fetchGallery();

    return () => controller.abort();
  }, [id, page, pageSize, token, refreshKey]);

  return { gallery, loading, error };
}
