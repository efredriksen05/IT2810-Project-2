import ArtworkGrid from "../components/ArtworkGrid";
import Hero from "../components/Hero";
import { useArtworks } from "../hooks/useArtworks";

export default function HomePage() {
  const { artworks, loading, error } = useArtworks();

  if (loading) return <p>Loading artworks...</p>;
  if (error) return <p>Error: {error}</p>;

  return (
    <main>
      <Hero />
      <ArtworkGrid artworks={artworks} />
    </main>
  );
}
