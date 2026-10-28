import type { User } from "../types/User";
import GalleryCard from "../components/GalleryCard";
import { LucidePlus } from "lucide-react";
import { useEffect, useState } from "react";
import type { Gallery } from "../types/Gallery";
import CreateGalleryModal from "../components/CreateGalleryModal";

export default function ProfilePage() {
  const [showCreateGallery, setShowCreateGallery] = useState(false);
  const storedUser = sessionStorage.getItem("user");

  const [galleries, setGalleries] = useState<Gallery[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshGalleries, setRefreshGalleries] = useState(0);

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
        const token = sessionStorage.getItem("token");

        const response = await fetch("/graphql", {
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

        const result = await response.json();

        if (result.errors?.length) {
          throw new Error(result.errors[0].message);
        }

        setGalleries(result.data.myGalleries);
      } catch (error) {
        console.error("Error fetching galleries:", error);
      } finally {
        setIsLoading(false);
      }
    }

    void fetchGalleries();
  }, [refreshGalleries]);

  const user: User | null = storedUser ? JSON.parse(storedUser) : null;

  return (
    <div className="profile">
      <div className="cover bg-amber-300 h-50 w-full relative"></div>
      <div className="relative z-10 -mt-16 ml-20 flex items-center gap-6">
        <div className="h-44 w-44 shrink-0 rounded-full border-4 border-white bg-gray-300"></div>
        <h1 className="font-bold text-4xl mt-16">
          {user ? user.username : "Not logged in"}
        </h1>
      </div>
      <div className="flex items-center gap-4 ml-20 mt-20">
        <h1 className="text-3xl font-light">Your Gallery</h1>

        <button
          type="button"
          onClick={() => setShowCreateGallery(true)}
          className="rounded-full h-12 w-12 border-gray-200 border-2 flex items-center justify-center cursor-pointer hover:bg-gray-100"
        >
          <LucidePlus />
        </button>
      </div>
      {showCreateGallery && (
        <CreateGalleryModal
          onClose={() => setShowCreateGallery(false)}
          onCreated={() => setRefreshGalleries((prev) => prev + 1)}
        />
      )}
      <div className="mt-6 ml-20">
        {isLoading ? (
          <p>Loading galleries...</p>
        ) : galleries.length === 0 ? (
          <p className="text-gray-500">No galleries created</p>
        ) : (
          <div className="flex flex-wrap gap-6">
            {galleries.map((gallery) => (
              <GalleryCard
                key={gallery.id}
                title={gallery.title}
                artworkCount={gallery.artworkIds.length}
                imageUrl=""
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
