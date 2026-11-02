import { Link, useParams } from "react-router-dom";
import { useGallery } from "../hooks/useGallery";
import { useState } from "react";
import ArtworkGrid from "../components/ArtworkGrid";
import Pagination from "../components/Pagination";

export default function GalleryPage() {
  const { id = "" } = useParams();
  const [page, setPage] = useState(1);
  const pageSize = 12;

  const { gallery, loading, error } = useGallery(id, page, pageSize);
  const totalPages = Math.ceil((gallery?.totalCount ?? 0) / pageSize);

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-8">
      <Link
        to="/profile"
        className="inline-block text-gray-700 underline focus-visible:outline-2"
      >
        ← Back to profile
      </Link>

      {loading ? (
        <p role="status" className="mt-6">
          Loading gallery...
        </p>
      ) : error ? (
        <p role="alert" className="mt-6 text-red-700">
          Could not load gallery: {error}
        </p>
      ) : !gallery ? (
        <h1 className="mt-6 text-3xl">Gallery not found</h1>
      ) : (
        <div className="mt-6">
          <h1 className="break-words font-serif text-4xl">{gallery.title}</h1>
          <p className="mt-2 text-gray-600">
            {gallery.totalCount}{" "}
            {gallery.totalCount === 1 ? "artwork" : "artworks"}
          </p>
          {gallery.totalCount === 0 ? (
            <p className="mt-8 text-gray-600">
              This gallery has no artworks yet.
            </p>
          ) : (
            <>
              <ArtworkGrid artworks={gallery.artworks} />

              {totalPages > 1 && (
                <Pagination
                  page={page}
                  totalPages={totalPages}
                  onPageChange={setPage}
                />
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
