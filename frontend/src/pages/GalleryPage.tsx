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
    <section className="relative w-full px-4 pb-12 pt-24 sm:px-8 lg:px-16">
      <Link
        to="/profile"
        className="absolute left-4 top-4 inline-block p-2 text-gray-700 hover:text-black focus-visible:outline-2 focus-visible:outline-offset-2 dark:text-gray-300 dark:hover:text-white"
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
        <div>
          <header className="mb-8 flex flex-col gap-3 border-b border-gray-300 pb-6 dark:border-[#504b46] sm:flex-row sm:items-end sm:justify-between sm:gap-8">
            <h1 className="min-w-0 break-words font-serif text-4xl font-normal leading-tight sm:text-5xl">
              {gallery.title}
            </h1>

            <p className="shrink-0 text-sm text-gray-600 dark:text-gray-400 sm:pb-1 sm:text-base">
              {gallery.totalCount}{" "}
              {gallery.totalCount === 1 ? "artwork" : "artworks"}
            </p>
          </header>
          {gallery.totalCount === 0 ? (
            <p className="mt-8 text-gray-600 dark:text-gray-400">
              This gallery has no artworks yet.
            </p>
          ) : (
            <>
              <div className="[&_.artwork-grid]:!mx-0">
                <ArtworkGrid artworks={gallery.artworks} />
              </div>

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
