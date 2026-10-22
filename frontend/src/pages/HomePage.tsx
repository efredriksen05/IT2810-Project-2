import { useState, useEffect } from "react";
import ArtworkGrid from "../components/ArtworkGrid";
import Hero from "../components/Hero";
import Pagination from "../components/Pagination";
import { useArtworks } from "../hooks/useArtworks";
import CatalogueControls from "../components/CatalogueControls";
import type { ArtworkSort } from "../types/ArtworkSort";

const PAGE_SIZE = 12;

export default function HomePage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [artist, setArtist] = useState("");
  const [sort, setSort] = useState<ArtworkSort | undefined>(undefined);
  const [showLoading, setShowLoading] = useState(false);

  const { artworks, totalCount, loading, error } = useArtworks(
    page,
    PAGE_SIZE,
    search,
    artist,
    sort,
  );
  useEffect(() => {
    if (!loading) return;

    const timer = window.setTimeout(() => {
      setShowLoading(true);
    }, 300);

    return () => {
      window.clearTimeout(timer);
    };
  }, [loading]);

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);
  function handleSearch(value: string) {
    setShowLoading(false);
    setSearch(value.trim());
    setPage(1);
  }

  function handleArtistChange(value: string) {
    setShowLoading(false);
    setArtist(value);
    setPage(1);
  }

  function handleSortChange(value: ArtworkSort | undefined) {
    setShowLoading(false);
    setSort(value);
    setPage(1);
  }

  function handlePageChange(value: number) {
    setShowLoading(false);
    setPage(value);
  }

  function handleReset() {
    setShowLoading(false);
    setSearch("");
    setArtist("");
    setSort(undefined);
    setPage(1);
  }

  return (
    <main>
      <Hero />

      <section aria-label="Artworks">
        <CatalogueControls
          onSearch={handleSearch}
          artist={artist}
          onArtistChange={handleArtistChange}
          sort={sort}
          onSortChange={handleSortChange}
          totalCount={totalCount}
          onReset={handleReset}
        />
        {error && <p role="alert">Error: {error}</p>}

        <p role="status" className="mx-8 min-h-6 text-sm text-gray-600">
          {loading && showLoading ? "Loading artworks..." : ""}
        </p>

        <div aria-busy={loading}>
          {!error && artworks.length > 0 && <ArtworkGrid artworks={artworks} />}

          {!loading && !error && artworks.length === 0 && (
            <p className="mx-8 my-8 text-gray-600">
              No artworks match your search and filters. Try changing your
              selections or use Clear all.
            </p>
          )}
        </div>

        {!error && (
          <Pagination
            page={page}
            totalPages={totalPages}
            onPageChange={handlePageChange}
          />
        )}
      </section>
    </main>
  );
}
