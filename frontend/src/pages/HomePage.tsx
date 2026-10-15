import { useState } from "react";
import ArtworkGrid from "../components/ArtworkGrid";
import Hero from "../components/Hero";
import Pagination from "../components/Pagination";
import { useArtworks } from "../hooks/useArtworks";

const PAGE_SIZE = 12;

export default function HomePage() {
  const [page, setPage] = useState(1);

  const { artworks, totalCount, loading, error } = useArtworks(page, PAGE_SIZE);

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  return (
    <main>
      <Hero />

      <section aria-label="Artworks">
        {error && <p role="alert">Error: {error}</p>}

        {loading && <p role="status">Loading artworks...</p>}

        <div aria-busy={loading}>
          <ArtworkGrid artworks={artworks} />
        </div>

        {!error && (
          <Pagination
            page={page}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        )}
      </section>
    </main>
  );
}
