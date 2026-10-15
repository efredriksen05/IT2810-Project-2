import { useArtworks } from "../hooks/useArtworks";

export default function Artworks() {
  const { artworks, loading, error } = useArtworks();

  if (loading) return <p>Loading artworks...</p>;
  if (error) return <p>Error: {error}</p>;

  const artwork = artworks.find((artwork) => artwork.image_id);

  return (
    <div>
      <h1>Artex gallery</h1>
      <p>Number of artworks: {artworks.length}</p>
      <a href="https://www.artic.edu/iiif/2/0733f425-09fb-2b36-8aa5-c802aba6f0b4/full/400,/0/default.jpg">
        JA
      </a>
      {artwork && (
        <img
          //Link som funker hardkodet fra metmuseum
          // src="https://images.metmuseum.org/CRDImages/ep/original/DP-42549-001.jpg"

          //Link som ikke funker hardkodet fra chiacgo
          // src="https://www.artic.edu/iiif/2/2d484387-2509-5e8e-2c43-22f9981972eb/full/843,/0/default.jpg"

          //Link sånn som den egt skal være og tar inn id fra backend fra chicago
          src={`https://www.artic.edu/iiif/2/${artwork.image_id}/full/400,/0/default.jpg`}
          alt={artwork.title}
          width={300}
        />
      )}
    </div>
  );
}
