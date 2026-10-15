import { useArtworks } from "../hooks/useArtworks";

export default function Artworks() {
  const { artworks, loading, error } = useArtworks();

  if (loading) return <p>Loading artworks...</p>;
  if (error) return <p>Error: {error}</p>;

  return (
    <div>
      <h1>Artex gallery</h1>
      <p>Number of artworks: {artworks.length}</p>
      <div>
        {artworks.map((artwork) => (
          <div key={artwork.id}>
            <h2>{artwork.title}</h2>
            <p>{artwork.artist_display || "Unknown artist"}</p>

            {artwork.image_url && (
              <img
                src={artwork.image_url}
                alt={artwork.title}
                loading="lazy"
                width={300}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
