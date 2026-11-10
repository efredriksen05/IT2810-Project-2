import GalleryCard from "../components/gallery/GalleryCard";
import { LucidePlus } from "lucide-react";
import { useEffect, useState } from "react";
import type { Gallery } from "../types/Gallery";
import CreateGalleryModal from "../components/gallery/CreateGalleryModal";
import { useGalleryCoverImages } from "../hooks/useGalleryCoverImages";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuthStore } from "../store/authStore";

const coverColors = [
  "#F3CA34", // Yellow
  "#D69C9A", // Red
  "#EBD5DC", // Purple
  "#E79DA3", // Pink
  "#D3CF5C", // Green
  "#80AFBB", // Blue
];

export default function ProfilePage() {
  const navigate = useNavigate();
  const { pathname, search, hash, state } = useLocation();

  const [successMessage, setSuccessMessage] = useState<string>(() =>
    typeof state?.successMessage === "string" ? state.successMessage : "",
  );

  useEffect(() => {
    if (!successMessage) return;

    navigate(`${pathname}${search}${hash}`, {
      replace: true,
      state: null,
    });

    const timer = window.setTimeout(() => {
      setSuccessMessage("");
    }, 6000);

    return () => window.clearTimeout(timer);
  }, [successMessage, navigate, pathname, search, hash]);

  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.token);
  const logout = useAuthStore((state) => state.logout);

  const [coverColor] = useState(() => {
    const randomIndex = Math.floor(Math.random() * coverColors.length);
    return coverColors[randomIndex];
  });
  const [coverImage, setCoverImage] = useState<string | null>(null);

  const [showCreateGallery, setShowCreateGallery] = useState(false);
  const [profileImage, setProfileImage] = useState<string | null>(null);

  const [galleries, setGalleries] = useState<Gallery[]>([]);
  const galleryCoverImages = useGalleryCoverImages(galleries);
  const [isLoading, setIsLoading] = useState(true); // Galleries
  const [isLoadingImages, setIsLoadingImages] = useState(true);
  const [refreshGalleries, setRefreshGalleries] = useState(0);

  useEffect(() => {
    async function fetchProfileImage() {
      const query = `
      query {
        me {
          profileImage
          coverImage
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
          throw new Error("Could not fetch profile image");
        }

        const result = await response.json();

        if (result.errors?.length) {
          throw new Error(result.errors[0].message);
        }

        setProfileImage(result.data.me.profileImage);
        setCoverImage(result.data.me.coverImage);
      } catch (error) {
        console.error("Error fetching profile images:", error);
      } finally {
        setIsLoadingImages(false);
      }
    }

    void fetchProfileImage();
  }, [token]);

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
  }, [refreshGalleries, token]);

  async function handleCoverImageChange(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      alert("Please select a JPEG, PNG or WebP image");
      return;
    }

    if (file.size > 2_000_000) {
      alert("Image must be smaller than 2 MB");
      return;
    }

    const reader = new FileReader();

    reader.onload = async () => {
      const image = reader.result;
      if (typeof image !== "string") return;

      const mutation = `
      mutation UpdateCoverImage($image: String!) {
        updateCoverImage(image: $image) {
          coverImage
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
            query: mutation,
            variables: { image },
          }),
        });

        if (!response.ok) {
          throw new Error("Could not upload cover image");
        }

        const result = await response.json();

        if (result.errors?.length) {
          throw new Error(result.errors[0].message);
        }

        setCoverImage(result.data.updateCoverImage.coverImage);
      } catch (error) {
        console.error("Error uploading cover image:", error);
        alert("Could not save cover image");
      }
    };

    reader.readAsDataURL(file);
  }

  async function handleProfileImageChange(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      alert("Please select a JPEG, PNG or WebP image");
      return;
    }

    if (file.size > 2_000_000) {
      alert("Image must be smaller than 2 MB");
      return;
    }

    const reader = new FileReader();

    reader.onload = async () => {
      const image = reader.result;
      if (typeof image !== "string") return;

      const mutation = `
      mutation UpdateProfileImage($image: String!) {
        updateProfileImage(image: $image) {
          id
          username
          profileImage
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
            query: mutation,
            variables: { image },
          }),
        });

        if (!response.ok) {
          throw new Error("Could not upload profile image");
        }

        const result = await response.json();

        if (result.errors?.length) {
          throw new Error(result.errors[0].message);
        }

        setProfileImage(result.data.updateProfileImage.profileImage);
      } catch (error) {
        console.error("Error uploading profile image:", error);
        alert("Could not save profile image");
      }
    };

    reader.readAsDataURL(file);
  }

  function handleLogout() {
    logout();
    navigate("/");
  }

  return (
    <div className="profile min-h-dvh bg-white text-[#292624] dark:bg-[#171615] dark:text-[#f3f0ea]">
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed bottom-8 left-4 right-4 z-50 sm:bottom-12 sm:left-auto sm:right-8 sm:w-full sm:max-w-md"
      >
        {successMessage && (
          <p className="rounded-lg border border-gray-300 bg-white px-5 py-4 text-base leading-relaxed text-gray-800 shadow-lg dark:border-[#504b46] dark:bg-[#242321] dark:text-[#e6dfd6]">
            {successMessage}
          </p>
        )}
      </div>
      <Link
        to="/"
        className="absolute left-4 top-4 z-20 inline-flex items-center rounded-md border border-[#dedbd8] bg-white/90 px-4 py-2 text-sm text-[#514943] shadow-sm backdrop-blur transition-colors hover:bg-[#f4f1ee] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#80766f] dark:border-[#504b46] dark:bg-[#242321]/90 dark:text-[#e6dfd6] dark:hover:bg-[#302e2a] dark:focus-visible:outline-[#b6aaa0]"
      >
        ← Back
      </Link>

      <button
        type="button"
        onClick={handleLogout}
        className="absolute right-4 top-4 z-20 cursor-pointer rounded-md border border-[#dedbd8] bg-white/90 px-4 py-2 text-sm text-[#514943] shadow-sm backdrop-blur transition-colors hover:bg-[#f4f1ee] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#80766f] dark:border-[#504b46] dark:bg-[#242321]/90 dark:text-[#e6dfd6] dark:hover:bg-[#302e2a] dark:focus-visible:outline-[#b6aaa0]"
      >
        Log out
      </button>

      <div
        className="group cover relative h-50 w-full"
        style={{
          backgroundColor: isLoadingImages ? "#D1D5DB" : coverColor,
        }}
      >
        {isLoadingImages ? (
          <div className="h-full w-full animate-pulse bg-gray-300" />
        ) : (
          coverImage && (
            <img
              src={coverImage}
              alt="Cover"
              className="h-full w-full object-cover"
            />
          )
        )}

        <label
          htmlFor="cover-image-input"
          className="absolute bottom-4 right-4 z-20 cursor-pointer rounded-full bg-white px-4 py-2 text-sm text-gray-700 opacity-0 shadow-sm transition-opacity duration-200 group-hover:opacity-100 hover:bg-gray-100 dark:bg-[#242321] dark:text-gray-200 dark:hover:bg-[#35322e]"
        >
          Change
        </label>

        <input
          id="cover-image-input"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleCoverImageChange}
          className="hidden"
        />
      </div>
      <div className="picture-and-username relative z-10 -mt-16 ml-20 flex items-center gap-6">
        <label className="profile-pic group relative block h-44 w-44 shrink-0 cursor-pointer overflow-hidden rounded-full border-4 border-white bg-gray-300 dark:border-[#171615]">
          {isLoadingImages ? (
            <div className="h-full w-full animate-pulse rounded-full bg-gray-300" />
          ) : profileImage ? (
            <img
              src={profileImage}
              alt="Profile"
              className="h-full w-full rounded-full object-cover"
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-gray-500">
              Choose image
            </span>
          )}

          {/* Hover overlay */}
          <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
            <span className="text-sm font-medium text-white">Change image</span>
          </div>

          <input
            type="file"
            accept="image/*"
            onChange={handleProfileImageChange}
            className="hidden"
          />
        </label>
        <h1 className="font-bold text-4xl mt-16">
          {user ? user.username : "Not logged in"}
        </h1>
      </div>
      <div className="flex items-center gap-4 ml-20 mt-20">
        <h1 className="text-3xl font-light">Your Gallery</h1>

        <button
          type="button"
          onClick={() => setShowCreateGallery(true)}
          aria-label="Create gallery"
          className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border-2 border-gray-200 bg-white/90 transition-colors hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#80766f] dark:border-[#504b46] dark:bg-[#242321] dark:hover:bg-[#302e2a]"
        >
          <LucidePlus aria-hidden="true" />
        </button>
      </div>
      {showCreateGallery && (
        <CreateGalleryModal
          onClose={() => setShowCreateGallery(false)}
          onCreated={() => setRefreshGalleries((prev) => prev + 1)}
        />
      )}
      <div className="mt-6 mb-16 ml-20">
        {isLoading ? (
          <p>Loading galleries...</p>
        ) : galleries.length === 0 ? (
          <p className="text-gray-500 dark:text-gray-400">
            No galleries created
          </p>
        ) : (
          <div className="flex flex-wrap gap-6">
            {galleries.map((gallery) => (
              <GalleryCard
                key={gallery.id}
                id={gallery.id}
                title={gallery.title}
                artworkCount={gallery.artworkIds.length}
                imageUrls={galleryCoverImages[gallery.id] ?? []}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
