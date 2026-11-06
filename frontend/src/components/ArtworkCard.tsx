import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Plus } from "lucide-react";
import type { Artwork } from "../types/Artwork";
import { useAuthStore } from "../store/authStore";
import AddToGalleryModal from "./AddToGalleryModal";
import "./ArtworkCard.css";

type ArtworkCardProps = {
  artwork: Artwork;
};

function ArtworkImage({ src, alt }: { src: string; alt: string }) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return <div className="artwork-card__placeholder">Image unavailable</div>;
  }

  return (
    <img
      className="artwork-card__image"
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setHasError(true)}
    />
  );
}

export default function ArtworkCard({ artwork }: ArtworkCardProps) {
  const artist = artwork.artist_display?.trim() || "Unknown artist";
  const location = useLocation();
  const navigate = useNavigate();
  const isLoggedIn = useAuthStore((state) => Boolean(state.token));
  const [showGalleryModal, setShowGalleryModal] = useState(false);

// Made with AI help.
  function rememberCataloguePosition() {
    try {
      sessionStorage.setItem("catalogue-return", JSON.stringify({
        url: `${location.pathname}${location.search}`,
        scrollY: window.scrollY,
      }));
    } catch {
    }
  }

  return (
    <article className="artwork-card relative">
      <Link
        to={`/artworks/${artwork.id}`}
        state={{ from: `${location.pathname}${location.search}`, scrollY: window.scrollY }}
        onClick={rememberCataloguePosition}
      >
        {artwork.image_url ? (
          <ArtworkImage
            key={artwork.image_url}
            src={artwork.image_url}
            alt={artwork.image_url || `${artwork.title} by ${artist}`}
          />
        ) : (
          <div className="artwork-card__placeholder">Image unavailable</div>
        )}

        <h3 className="artwork-card__title">{artwork.title}</h3>
        <p className="artwork-card__artist">{artist}</p>
      </Link>

      <button
        type="button"
        aria-label={isLoggedIn ? `Add ${artwork.title} to a gallery` : "Sign in to add this artwork to a gallery"}
        title={isLoggedIn ? "Add to gallery" : "Sign in to add to a gallery"}
        onClick={() => {
          if (isLoggedIn) setShowGalleryModal(true);
          else navigate("/login");
        }}
        className="absolute right-5 top-5 z-10 grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-gray-300 bg-white/95 text-gray-700 shadow-sm transition hover:border-gray-500 hover:bg-white hover:text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700"
      >
        <Plus size={21} strokeWidth={1.7} aria-hidden="true" />
      </button>

      {showGalleryModal && (
        <AddToGalleryModal
          artworkId={artwork.id}
          onClose={() => setShowGalleryModal(false)}
        />
      )}
    </article>
  );
}
