import { Link, useParams, useLocation, useNavigate } from "react-router-dom";
import { LucideArrowLeft } from "lucide-react";
import { LucidePlus } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useAuthStore } from "../store/authStore";
import SuccessToast from "../components/SuccessToast";
import { useSuccessMessage } from "../hooks/common/useSuccessMessage";
import LoginRequiredDialog from "../components/LoginRequiredDialog";

// Components
import AddToGalleryModal from "../components/gallery/AddToGalleryModal";
import ArtworkDetails from "../components/artwork/ArtworkDetails";

// Hooks
import { useArtwork } from "../hooks/artwork/useArtwork";

// ChatGPT was used to assist with the implementation of this page.
export default function ArtworkDetailPage() {
  // Router
  const { id } = useParams();
  const location = useLocation();

  const navigate = useNavigate();
  const isLoggedIn = useAuthStore((state) => Boolean(state.token));

  // State
  const [showLoginDialog, setShowLoginDialog] = useState(false);
  const [showGalleryModal, setShowGalleryModal] = useState(
    () => isLoggedIn && location.state?.openGallery === true,
  );
  const { successMessage, setSuccessMessage } = useSuccessMessage();

  // Hooks
  const artworkId = Number(id);
  const { artwork, loading, error } = useArtwork(artworkId);

  const titleRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!isLoggedIn || location.state?.openGallery !== true) return;

    navigate(`${location.pathname}${location.search}${location.hash}`, {
      replace: true,
      state: {
        ...location.state,
        openGallery: false,
      },
    });
  }, [isLoggedIn, location, navigate]);

  useEffect(() => {
    if (loading || error || !artwork) return;
    if (document.activeElement !== document.body) return;

    titleRef.current?.focus();
  }, [artwork, loading, error]);

  // Navigation
  const from = location.state?.from;

  const showFilters = location.state?.showFilters === true;

  const backTo =
    typeof from === "string" && from.startsWith("/") && !from.startsWith("//")
      ? from
      : "/";

  if (loading) {
    return (
      <p role="status" className="p-8">
        Loading artwork...
      </p>
    );
  }

  if (error) {
    return (
      <p role="alert" className="p-8">
        Error: {error}
      </p>
    );
  }

  if (!artwork) {
    return <p className="p-8">Artwork not found.</p>;
  }

  const artist = artwork.artist_display?.trim() || "Unknown artist";

  return (
    <section className="mx-auto px-5 w-full max-w-7xl pt-14 pb-20 sm:px-10 md:pb-14 lg:px-16 lg:py-20">
      <Link
        aria-label="Back to catalogue"
        to={backTo}
        state={{ showFilters }}
        className="absolute left-6 top-6 z-10 inline-flex items-center rounded-full border border-[#dedbd8] bg-white/90 p-4 text-sm text-[#514943] transition-colors hover:bg-[#f4f1ee] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#80766f] dark:border-[#504b46] dark:bg-[#242321]/90 dark:text-[#e6dfd6] dark:hover:bg-[#302e2a] dark:focus-visible:outline-[#b6aaa0]"
      >
        <LucideArrowLeft size={18} />
      </Link>

      <div className="grid gap-12 md:mt-10 lg:grid-cols-2 lg:items-start lg:gap-20">
        <div className="mt-14 lg:mt-0">
          <div className="flex items-center gap-5">
            <h1
              ref={titleRef}
              tabIndex={-1}
              className="font-serif text-5xl leading-tight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-[#e6dfd6] sm:text-6xl"
            >
              {artwork.title}
            </h1>

            <button
              type="button"
              aria-label={
                isLoggedIn
                  ? "Add artwork to gallery"
                  : "Sign in to add this artwork to a gallery"
              }
              onClick={() => {
                if (isLoggedIn) {
                  setShowGalleryModal(true);
                } else {
                  setShowLoginDialog(true);
                }
              }}
              className="flex p-4 shrink-0 cursor-pointer items-center justify-center rounded-full border border-gray-300 text-2xl font-light text-gray-500 transition-[background-color,border-color,color] hover:border-gray-500 hover:text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:border-[#504b46] dark:text-gray-300 dark:hover:border-gray-400 dark:hover:text-white dark:focus-visible:outline-[#e6dfd6]"
            >
              <span className="flex items-center justify-center">
                <LucidePlus size={20} />
              </span>
            </button>
          </div>

          <div className="mt-6 flex items-center gap-20 text-sm text-gray-500 dark:text-gray-400 sm:text-base">
            <p>{artist}</p>

            {artwork.date_display && (
              <p className="shrink-0">{artwork.date_display}</p>
            )}
          </div>
          <ArtworkDetails artwork={artwork} className="mt-16 hidden lg:block" />
        </div>

        {/* Artwork image */}
        <div className="flex justify-center lg:justify-end">
          {artwork.image_url ? (
            <img
              src={artwork.image_url}
              alt={`${artwork.title} by ${artist}`}
              className="h-auto max-h-107.5 w-full max-w-xl bg-[#f5f4f1] object-contain dark:bg-[#302e2a]"
            />
          ) : (
            <div className="flex aspect-4/3 w-full max-w-xl items-center justify-center bg-gray-100 text-gray-500 dark:bg-[#242321] dark:text-gray-400">
              Image unavailable
            </div>
          )}
        </div>
      </div>

      {/* Details */}
      <ArtworkDetails artwork={artwork} className="mt-16 lg:hidden" />

      <SuccessToast message={successMessage} />

      {showGalleryModal && (
        <AddToGalleryModal
          artworkId={artwork.id}
          onClose={() => setShowGalleryModal(false)}
          onAdded={(galleryTitle) =>
            setSuccessMessage(
              `"${artwork.title}" was added to "${galleryTitle}".`,
            )
          }
        />
      )}
      {showLoginDialog && (
        <LoginRequiredDialog
          onClose={() => setShowLoginDialog(false)}
          onLoggedIn={() => {
            setShowLoginDialog(false);
            setShowGalleryModal(true);
          }}
          onLogin={() => {
            navigate("/login", {
              state: {
                pendingArtworkId: artwork.id,
                from: backTo,
                showFilters,
              },
            });
          }}
        />
      )}
    </section>
  );
}
