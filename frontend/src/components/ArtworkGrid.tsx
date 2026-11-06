import type { Artwork } from "../types/Artwork";
import ArtworkCard from "./ArtworkCard";
import "./ArtworkGrid.css";

type ArtworkGridProps = {
  artworks: Artwork[];
  showGalleryActions?: boolean;
};

export default function ArtworkGrid({ artworks, showGalleryActions = true }: ArtworkGridProps) {
  if (artworks.length === 0) {
    return <p>No artworks to display.</p>;
  }

  return (
    <ul className="artwork-grid" aria-label="Artwork results" role="list">
      {artworks.map((artwork) => (
        <li key={artwork.id}>
          <ArtworkCard artwork={artwork} showGalleryAction={showGalleryActions} />
        </li>
      ))}
    </ul>
  );
}
