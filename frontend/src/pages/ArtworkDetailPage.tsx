import { useParams, useLocation, useNavigate } from "react-router-dom";
import { LucidePlus } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useAuthStore } from "../store/authStore";
import SuccessToast from "../components/SuccessToast";
import { useSuccessMessage } from "../hooks/common/useSuccessMessage";
import LoginRequiredDialog from "../components/LoginRequiredDialog";
import BackLink from "../components/BackLink";
import NotFound from "../components/NotFound";

// Components
import AddToGalleryModal from "../components/gallery/AddToGalleryModal";
import ArtworkDetails from "../components/artwork/ArtworkDetails";

// Hooks
import { useArtwork } from "../hooks/artwork/useArtwork";
import { useFocusOnLoad } from "../hooks/common/useFocusOnLoad";
import { usePageTitle } from "../hooks/common/usePageTitle";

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

  usePageTitle(
    artwork?.title ?? (loading || error ? "Artwork" : "Artwork not found"),
  );
  useFocusOnLoad(titleRef, !loading && !error && Boolean(artwork));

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
    return (
      <NotFound
        title="Artwork not found"
        message="There is no artwork at this address. It may have been removed, or the link may be wrong."
      />
    );
  }

  const artist = artwork.artist_display?.trim() || "Unknown artist";

  return (
    <article className="mx-auto px-5 w-full max-w-7xl pt-14 pb-20 sm:px-10 md:pb-14 lg:px-16 lg:py-20">
      <BackLink to={backTo} state={{ showFilters }} label="Back to catalogue" />

      <div className="grid gap-12 md:mt-10 lg:grid-cols-2 lg:items-start lg:gap-20">
        <div className="mt-14 lg:mt-0">
          <div className="flex items-center gap-5">
            <h1
              ref={titleRef}
              tabIndex={-1}
              className="font-serif text-5xl leading-tight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-accent-dark sm:text-6xl"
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
              className="flex p-4 shrink-0 cursor-pointer items-center justify-center rounded-full border border-gray-300 text-2xl font-light text-gray-500 transition-[background-color,border-color,color] hover:border-gray-500 hover:text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:border-border-dark dark:text-gray-300 dark:hover:border-gray-400 dark:hover:text-white dark:focus-visible:outline-accent-dark"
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
        <figure className="flex justify-center lg:justify-end">
          {artwork.image_url ? (
            <img
              src={artwork.image_url}
              alt={`${artwork.title} by ${artist}`}
              className="h-auto max-h-107.5 w-full max-w-xl bg-[#f5f4f1] object-contain dark:bg-surface-hover-dark"
            />
          ) : (
            <div className="flex aspect-4/3 w-full max-w-xl items-center justify-center bg-gray-100 text-gray-500 dark:bg-surface-dark dark:text-gray-400">
              Image unavailable
            </div>
          )}
        </figure>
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
    </article>
  );
}
