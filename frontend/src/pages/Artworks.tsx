import ArtworkGrid from "../components/ArtworkGrid";
import { useArtworks } from "../hooks/useArtworks";

export default function Artworks() {
  const { artworks, loading, error } = useArtworks();

  if (loading) return <p>Loading artworks...</p>;
  if (error) return <p>Error: {error}</p>;

  return (
    <div>
      <h1>Artex gallery</h1>
      <p>Number of artworks: {artworks.length}</p>
      <ArtworkGrid artworks={artworks} />
    </div>
  );
}
