import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import type { Artwork } from "../types/Artwork";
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
    <article className="artwork-card">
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
    </article>
  );
}
