import { LucideX } from "lucide-react";
import { useState } from "react";
import { useAuthStore } from "../../store/authStore";

type CreateGalleryModalProps = {
  onClose: () => void;
  onCreated: () => void;
};

export default function CreateGalleryModal({
  onClose,
  onCreated,
}: CreateGalleryModalProps) {
  const [title, setTitle] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState("");

  const token = useAuthStore((state) => state.token);

  async function handleCreateGallery() {
    if (!title.trim() || isCreating) return;

    setIsCreating(true);
    setError("");

    const query = `
    mutation CreateGallery($title: String!) {
      createGallery(title: $title) {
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
        body: JSON.stringify({
          query,
          variables: { title: title.trim() },
        }),
      });

      if (!response.ok) {
        throw new Error("Could not create gallery");
      }

      const result = await response.json();

      if (result.errors?.length) {
        throw new Error(result.errors[0].message);
      }

      if (!result.data?.createGallery) {
        throw new Error("Gallery was not created");
      }
      onCreated();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setIsCreating(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex text-center items-center justify-center bg-black/50">
      <div className="relative w-3/4 h-3/4 rounded-2xl bg-white p-8 shadow-xl dark:bg-[#242321] dark:text-[#f3f0ea]">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-6 right-6 cursor-pointer rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-[#e6dfd6]"
          aria-label="Close"
        >
          <LucideX size={28} />
        </button>

        <h2 className="text-3xl font-light">Create a new gallery</h2>
        <div className="illustration flex items-center justify-center mt-10">
          <div className="right h-40 w-40 bg-gray-300 border-2 border-white rounded-tl-lg rounded-bl-lg"></div>
          <div className="left">
            <div className="h-20 w-40 bg-gray-300 border-2 border-white rounded-tr-lg"></div>
            <div className="h-20 w-40 bg-gray-300 border-2 border-white rounded-br-lg"></div>
          </div>
        </div>
        <input
          id="gallery-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Enter gallery title"
          className="w-full rounded-lg border mt-10 border-gray-300 p-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-[#e6dfd6] dark:border-[#504b46] dark:bg-[#1d1c1a] dark:text-[#f3f0ea] dark:placeholder:text-gray-400"
        />
        <button
          type="button"
          onClick={handleCreateGallery}
          disabled={!title.trim() || isCreating}
          className={`w-full rounded-full h-15 text-xl mt-10 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-[#e6dfd6] ${
            title.trim() && !isCreating
              ? "bg-amber-300 cursor-pointer hover:bg-amber-400 text-gray-900"
              : "bg-gray-300 text-gray-500 cursor-not-allowed"
          }`}
        >
          {isCreating ? "Creating..." : "Create"}
        </button>
        {error && (
          <p role="alert" className="mt-4 text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
