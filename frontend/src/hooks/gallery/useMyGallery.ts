import { useEffect, useState } from "react";
import type { Gallery } from "../../types/Gallery";
import { useAuthStore } from "../../store/authStore";

type MyGalleriesResponse = {
  data?: {
    myGalleries: Gallery[];
  };
  errors?: { message: string }[];
};

// Fetches the logged-in user's galleries
export function useMyGalleries() {
  const token = useAuthStore((state) => state.token);

  const [galleries, setGalleries] = useState<Gallery[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchGalleries() {
      setIsLoading(true);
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
          signal: controller.signal,
          body: JSON.stringify({
            query: `
              query {
                myGalleries {
                  id
                  userId
                  title
                  artworkIds
                }
              }
            `,
          }),
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const result = (await response.json()) as MyGalleriesResponse;

        if (result.errors?.length) {
          throw new Error(result.errors[0].message);
        }

        if (!result.data) {
          throw new Error("Could not load galleries");
        }

        if (!controller.signal.aborted) {
          setGalleries(result.data.myGalleries);
        }
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err instanceof Error ? err.message : "Could not load galleries",
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void fetchGalleries();

    return () => controller.abort();
  }, [token, refreshKey]);

  function refetchGalleries() {
    setRefreshKey((prev) => prev + 1);
  }

  return { galleries, isLoading, error, refetchGalleries };
}
