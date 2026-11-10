import { useEffect, useState } from "react";
import type { Gallery } from "../../types/Gallery";
import { useAuthStore } from "../../store/authStore";

type AddToGalleryModalProps = {
  artworkId: number;
  onClose: () => void;
};

type GalleriesResponse = {
  data?: {
    myGalleries: Gallery[];
  };
  errors?: { message: string }[];
};

type AddArtworkResponse = {
  data?: {
    addArtworkToGallery: Gallery;
  };
  errors?: { message: string }[];
};

export default function AddToGalleryModal({
  artworkId,
  onClose,
}: AddToGalleryModalProps) {
  const [galleries, setGalleries] = useState<Gallery[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const token = useAuthStore((state) => state.token);

  useEffect(() => {
    async function fetchGalleries() {
      const query = `
        query {
          myGalleries {
            id
            userId
            title
            artworkIds
          }
        }
      `;

      try {
        const response = await fetch(`${import.meta.env.BASE_URL}graphql`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token ?? ""}`,
          },
          body: JSON.stringify({ query }),
        });

        if (!response.ok) {
          throw new Error("Could not fetch galleries");
        }

        const result = (await response.json()) as GalleriesResponse;

        if (result.errors?.length) {
          throw new Error(result.errors[0].message);
        }

        setGalleries(result.data?.myGalleries ?? []);
      } catch (error) {
        setMessage(
          error instanceof Error ? error.message : "Something went wrong",
        );
      } finally {
        setLoading(false);
      }
    }

    void fetchGalleries();
  }, [token]);

  async function handleAddToGallery(galleryId: string) {
    const mutation = `
      mutation AddArtworkToGallery($galleryId: ID!, $artworkId: Int!) {
        addArtworkToGallery(
          galleryId: $galleryId
          artworkId: $artworkId
        ) {
          id
          title
          artworkIds
        }
      }
    `;

    try {
      setMessage("");

      const response = await fetch(`${import.meta.env.BASE_URL}graphql`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token ?? ""}`,
        },
        body: JSON.stringify({
          query: mutation,
          variables: {
            galleryId,
            artworkId,
          },
        }),
      });

      if (!response.ok) {
        throw new Error("Could not add artwork to gallery");
      }

      const result = (await response.json()) as AddArtworkResponse;

      if (result.errors?.length) {
        throw new Error(result.errors[0].message);
      }

      onClose();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong",
      );
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-to-gallery-title"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-lg dark:bg-[#242321] dark:text-[#f3f0ea]"
      >
        <div className="flex items-center justify-between">
          <h2 id="add-to-gallery-title" className="font-serif text-2xl">
            Add to gallery
          </h2>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-2xl text-gray-500 hover:text-black dark:text-gray-300 dark:hover:text-white"
          >
            ×
          </button>
        </div>

        {loading ? (
          <p className="mt-6 text-gray-500 dark:text-gray-400">
            Loading galleries...
          </p>
        ) : galleries.length === 0 ? (
          <p className="mt-6 text-gray-500 dark:text-gray-400">
            You have not created any galleries yet.
          </p>
        ) : (
          <div className="mt-6 flex flex-col gap-3">
            {galleries.map((gallery) => (
              <button
                key={gallery.id}
                type="button"
                onClick={() => void handleAddToGallery(gallery.id)}
                className="rounded-lg border border-gray-200 px-4 py-3 text-left transition hover:bg-gray-100 dark:border-[#504b46] dark:hover:bg-[#35322e]"
              >
                {gallery.title}
              </button>
            ))}
          </div>
        )}

        {message && (
          <p role="alert" className="mt-4 text-sm text-red-600 dark:text-red-400">
            {message}
          </p>
        )}
      </div>
    </div>
  );
}
