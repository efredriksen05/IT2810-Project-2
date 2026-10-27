import type { User } from "../types/User";
import GalleryCard from "../components/GalleryCard";
import { LucidePlus } from "lucide-react";
import { useState } from "react";
import CreateGalleryModal from "../components/CreateGalleryModal";

export default function ProfilePage() {
  const [showCreateGallery, setShowCreateGallery] = useState(false);
  const storedUser = sessionStorage.getItem("user");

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
        <CreateGalleryModal onClose={() => setShowCreateGallery(false)} />
      )}
      <div className="mt-6 ml-20">
        <GalleryCard
          title="Autumn vibes"
          artworkCount={14}
          imageUrl="https://images.metmuseum.org/CRDImages/ep/original/DP-14201-023.jpg"
        />
      </div>
    </div>
  );
}
