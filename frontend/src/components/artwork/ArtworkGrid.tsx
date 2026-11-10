import type { Artwork } from "../../types/Artwork";
import type { ReactNode } from "react";
import ArtworkCard from "./ArtworkCard";
import "./ArtworkGrid.css";

type ArtworkGridProps = {
  artworks: Artwork[];
  renderAction?: (artwork: Artwork) => ReactNode;
  showGalleryActions?: boolean;
};

export default function ArtworkGrid({
  artworks,
  renderAction,
  showGalleryActions = true,
}: ArtworkGridProps) {
  if (artworks.length === 0) {
    return <p>No artworks to display.</p>;
  }

  return (
    <ul className="artwork-grid" aria-label="Artwork results" role="list">
      {artworks.map((artwork) => (
        <li key={artwork.id} className="relative">
          <ArtworkCard
            artwork={artwork}
            showGalleryAction={showGalleryActions}
          />
          {renderAction?.(artwork)}
        </li>
      ))}
    </ul>
  );
}
