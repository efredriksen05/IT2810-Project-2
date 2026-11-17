import type { Artwork } from "../../types/Artwork";
import type { ReactNode } from "react";
import ArtworkCard from "./ArtworkCard";

type ArtworkGridProps = {
  artworks: Artwork[];
  renderAction?: (artwork: Artwork) => ReactNode;
  showGalleryActions?: boolean;
  showFilters?: boolean;
};

export default function ArtworkGrid({
  artworks,
  renderAction,
  showGalleryActions = true,
  showFilters = false,
}: ArtworkGridProps) {
  if (artworks.length === 0) {
    return <p>No artworks to display.</p>;
  }

  return (
    <ul
      className="mx-8 mt-0 mb-20 grid list-none grid-cols-[repeat(auto-fill,minmax(220px,280px))] justify-center gap-6 p-0 lg:grid-cols-4"
      aria-label="Artwork results"
      role="list"
    >
      {artworks.map((artwork) => (
        <li key={artwork.id} className="relative min-w-0">
          <ArtworkCard
            artwork={artwork}
            showGalleryAction={showGalleryActions}
            showFilters={showFilters}
          />
          {renderAction?.(artwork)}
        </li>
      ))}
    </ul>
  );
}
