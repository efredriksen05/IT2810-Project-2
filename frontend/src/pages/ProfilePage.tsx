import { LucidePlus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";

// Components
import GalleryCard from "../components/gallery/GalleryCard";
import CreateGalleryModal from "../components/gallery/CreateGalleryModal";
import ProfileHeader from "../components/profile/ProfileHeader";
import Pagination from "../components/common/Pagination";

// Hooks
import { useProfileImages } from "../hooks/profile/useProfileImages";
import { useProfileImageActions } from "../hooks/profile/useProfileImageActions";
import { useDeleteAccount } from "../hooks/profile/useDeleteAccount";
import { useProfileGalleries } from "../hooks/gallery/useProfileGalleries";
import { useSuccessMessage } from "../hooks/common/useSuccessMessage";
import { useFocusOnLoad } from "../hooks/common/useFocusOnLoad";
import { usePageTitle } from "../hooks/common/usePageTitle";

// Store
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
  // Router
  const navigate = useNavigate();
  const { pathname, search, hash, state } = useLocation();

  // Page title and focus
  const headingRef = useRef<HTMLHeadingElement>(null);
  usePageTitle("Profile");
  useFocusOnLoad(headingRef);

  // Success message
  const { successMessage, setSuccessMessage } = useSuccessMessage();

  useEffect(() => {
    if (typeof state?.successMessage !== "string") return;

    setSuccessMessage(state.successMessage);

    navigate(`${pathname}${search}${hash}`, {
      replace: true,
      state: null,
    });
  }, [state, navigate, pathname, search, hash, setSuccessMessage]);

  // Auth
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.token);
  const logout = useAuthStore((state) => state.logout);

  // UI state
  const [coverColor] = useState(() => {
    const randomIndex = Math.floor(Math.random() * coverColors.length);
    return coverColors[randomIndex];
  });

  const [showCreateGallery, setShowCreateGallery] = useState(false);

  // Galleries
  const { galleries, isLoading, error, page, totalPages, setPage } =
    useProfileGalleries();

  // Profile image hooks
  const { uploadImage, removeImage, isUpdating, removalError } =
    useProfileImageActions(token);

  const { profileImage, coverImage, isLoadingImages } = useProfileImages(token);

  const { deleteAccount, deleting, error: deletionError } = useDeleteAccount();

  async function handleDeleteAccount() {
    if (!(await deleteAccount())) return;
    logout();
    navigate("/", { replace: true });
  }

  // Handlers
  async function handleCoverImageChange(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) await uploadImage(file, "cover");
  }

  async function handleProfileImageChange(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) await uploadImage(file, "profile");
  }

  // Logout
  function handleLogout() {
    logout();
    navigate("/");
  }

  return (
    <div className="profile min-h-dvh bg-white text-foreground-light dark:bg-canvas-dark dark:text-foreground-dark">
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed bottom-8 left-4 right-4 z-50 sm:bottom-12 sm:left-auto sm:right-8 sm:w-full sm:max-w-md"
      >
        {successMessage && (
          <p className="rounded-lg border border-gray-300 bg-white px-5 py-4 text-base leading-relaxed text-gray-800 shadow-lg dark:border-border-dark dark:bg-surface-dark dark:text-accent-dark">
            {successMessage}
          </p>
        )}
      </div>

      <ProfileHeader
        headingRef={headingRef}
        imageError={removalError}
        onLogout={handleLogout}
        onDeleteAccount={() => void handleDeleteAccount()}
        deletingAccount={deleting}
        accountError={deletionError}
        username={user?.username ?? "Not logged in"}
        coverColor={coverColor}
        coverImage={coverImage}
        profileImage={profileImage}
        isLoadingImages={isLoadingImages}
        isUpdatingImages={isUpdating}
        onRemoveCoverImage={() => void removeImage("cover")}
        onRemoveProfileImage={() => void removeImage("profile")}
        onCoverImageChange={handleCoverImageChange}
        onProfileImageChange={handleProfileImageChange}
      />
      <div className="mx-8 mt-10 flex items-center gap-4 sm:ml-20 sm:mr-0 sm:mt-20">
        <h2 className="text-3xl font-light">Your Gallery</h2>

        <button
          type="button"
          onClick={() => setShowCreateGallery(true)}
          aria-label="Create gallery"
          className="flex h-10 w-10 md:h-12 md:w-12 cursor-pointer items-center justify-center rounded-full border-2 border-gray-200 bg-white/90 transition-[background-color,border-color,color] hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:border-border-dark dark:bg-surface-dark dark:hover:bg-surface-hover-dark dark:focus-visible:outline-accent-dark"
        >
          <LucidePlus aria-hidden="true" className="size-5 md:size-auto" />
        </button>
      </div>
      {showCreateGallery && (
        <CreateGalleryModal onClose={() => setShowCreateGallery(false)} />
      )}
      <div className="mx-8 mt-6 mb-16 sm:ml-20 sm:mr-0">
        {isLoading ? (
          <p role="status">Loading galleries...</p>
        ) : error ? (
          <p role="alert" className="text-red-600">
            {error}
          </p>
        ) : galleries.length === 0 ? (
          <p className="text-gray-500 dark:text-gray-400">
            No galleries created
          </p>
        ) : (
          <ul className="flex flex-wrap gap-6">
            {galleries.map((gallery) => (
              <li key={gallery.id} className="min-w-0 max-w-full">
                <GalleryCard
                  id={gallery.id}
                  title={gallery.title}
                  artworkCount={gallery.artworkCount}
                  imageUrls={gallery.coverImageUrls}
                />
              </li>
            ))}
          </ul>
        )}
        <Pagination
          page={page}
          totalPages={totalPages}
          onPageChange={setPage}
          label="Gallery pagination"
        />
      </div>
    </div>
  );
}
