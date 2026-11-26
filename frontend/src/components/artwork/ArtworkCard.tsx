import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Plus } from "lucide-react";
import type { Artwork } from "../../types/Artwork";
import { useAuthStore } from "../../store/authStore";
import AddToGalleryModal from "../gallery/AddToGalleryModal";
import LoginRequiredDialog from "../auth/LoginRequiredDialog";

type ArtworkCardProps = {
  artwork: Artwork;
  showGalleryAction?: boolean;
  showFilters?: boolean;
  onAdded: (galleryTitle: string) => void;
};

// Shows a placeholder instead of a broken image if the museum's image fails
function ArtworkImage({ src, alt }: { src: string; alt: string }) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div className="grid aspect-4/5 w-full place-items-center bg-[#f5f4f1] text-[#595959] dark:bg-surface-hover-dark dark:text-gray-300">
        Image unavailable
      </div>
    );
  }

  return (
    <div className="overflow-hidden">
      <img
        className="block aspect-4/5 w-full object-contain bg-[#f5f4f1] transition-transform duration-300 ease-out group-hover:scale-[1.03] motion-reduce:transition-none dark:bg-transparent"
        src={src}
        alt={alt}
        loading="lazy"
        onError={() => setHasError(true)}
      />
    </div>
  );
}

// A catalogue or gallery card that links to the artwork, with a button for
// saving it to a gallery
export default function ArtworkCard({
  artwork,
  showGalleryAction = true,
  showFilters = false,
  onAdded,
}: ArtworkCardProps) {
  const artist = artwork.artist_display?.trim() || "Unknown artist";
  const location = useLocation();
  const navigate = useNavigate();
  const isLoggedIn = useAuthStore((state) => Boolean(state.token));
  const [showLoginDialog, setShowLoginDialog] = useState(false);
  // A user who logs in to save an artwork comes back here with the artwork's
  // ID in the history state, and the gallery dialog opens for that card
  const [showGalleryModal, setShowGalleryModal] = useState(
    () =>
      showGalleryAction &&
      isLoggedIn &&
      location.state?.openGallery === true &&
      location.state?.pendingArtworkId === artwork.id,
  );

  // Clears that state again, so the dialog does not reopen on back or refresh
  useEffect(() => {
    if (
      !showGalleryAction ||
      !isLoggedIn ||
      location.state?.openGallery !== true ||
      location.state?.pendingArtworkId !== artwork.id
    ) {
      return;
    }

    navigate(`${location.pathname}${location.search}${location.hash}`, {
      replace: true,
      state: {
        ...location.state,
        openGallery: false,
        pendingArtworkId: undefined,
      },
    });
  }, [showGalleryAction, isLoggedIn, location, artwork.id, navigate]);

  // Made with AI help.
  // Saves the scroll position and the card, so the catalogue can return to it
  // after the user has viewed the artwork or logged in
  function rememberCataloguePosition() {
    try {
      sessionStorage.setItem(
        "catalogue-return",
        JSON.stringify({
          url: `${location.pathname}${location.search}`,
          scrollY: window.scrollY,
          artworkId: artwork.id,
        }),
      );
    } catch (err) {
      console.warn("Could not save catalogue scroll position:", err);
    }
  }

  return (
    <article className="relative min-w-0 rounded-sm border border-[#dedede] bg-white p-4 text-left text-[#171717] dark:border-[#47433e] dark:bg-transparent dark:text-foreground-dark">
      <Link
        to={`/artworks/${artwork.id}`}
        data-artwork-id={artwork.id}
        className="group block rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gray-700 dark:focus-visible:outline-accent-dark"
        state={{ from: `${location.pathname}${location.search}`, showFilters }}
        onClick={rememberCataloguePosition}
      >
        {artwork.image_url ? (
          <ArtworkImage
            key={artwork.image_url}
            src={artwork.image_url}
            alt=""
          />
        ) : (
          <div className="grid aspect-4/5 w-full place-items-center bg-[#f5f4f1] text-[#595959] dark:bg-surface-hover-dark dark:text-gray-300">
            Image unavailable
          </div>
        )}

        <h3 className="mt-4 mb-2 line-clamp-2 text-2xl leading-[1.2] wrap-anywhere">
          {artwork.title}
        </h3>
        <p className="m-0 text-[#595959] wrap-anywhere dark:text-gray-300">
          {artist}
        </p>
      </Link>

      {showGalleryAction && (
        <button
          type="button"
          aria-label={
            isLoggedIn
              ? `Add ${artwork.title} to a gallery`
              : "Sign in to add this artwork to a gallery"
          }
          title={isLoggedIn ? "Add to gallery" : "Sign in to add to a gallery"}
          onClick={() => {
            if (isLoggedIn) {
              setShowGalleryModal(true);
            } else {
              setShowLoginDialog(true);
            }
          }}
          className="absolute right-5 top-5 z-10 grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-gray-300 bg-white/95 text-gray-700 shadow-sm transition-[background-color,border-color,color] hover:border-gray-500 hover:bg-white hover:text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:border-[#5b554e] dark:bg-input-dark/95 dark:text-gray-200 dark:hover:border-gray-400 dark:hover:bg-surface-active-dark dark:hover:text-white dark:focus-visible:outline-accent-dark"
        >
          <Plus size={21} strokeWidth={1.7} aria-hidden="true" />
        </button>
      )}

      {showGalleryAction && showGalleryModal && (
        <AddToGalleryModal
          artworkId={artwork.id}
          onAdded={onAdded}
          onClose={() => setShowGalleryModal(false)}
        />
      )}
      {showGalleryAction && showLoginDialog && (
        <LoginRequiredDialog
          onClose={() => setShowLoginDialog(false)}
          onLoggedIn={() => {
            setShowLoginDialog(false);
            setShowGalleryModal(true);
          }}
          onLogin={() => {
            rememberCataloguePosition();
            navigate("/login", {
              state: {
                pendingArtworkId: artwork.id,
                returnToCatalogue: true,
                from: `${location.pathname}${location.search}`,
                showFilters,
              },
            });
          }}
        />
      )}
    </article>
  );
}
