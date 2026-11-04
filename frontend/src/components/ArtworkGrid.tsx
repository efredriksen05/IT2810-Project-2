import type { Artwork } from "../types/Artwork";
import type { ReactNode } from "react";
import ArtworkCard from "./ArtworkCard";
import "./ArtworkGrid.css";

type ArtworkGridProps = {
  artworks: Artwork[];
  renderAction?: (artwork: Artwork) => ReactNode;
};

export default function ArtworkGrid({
  artworks,
  renderAction,
}: ArtworkGridProps) {
  if (artworks.length === 0) {
    return <p>No artworks to display.</p>;
  }

  return (
    <ul className="artwork-grid" aria-label="Artwork results" role="list">
      {artworks.map((artwork) => (
        <li key={artwork.id} className="relative">
          <ArtworkCard artwork={artwork} />
          {renderAction?.(artwork)}
        </li>
      ))}
    </ul>
  );
}
