import { Link, useParams, useLocation } from "react-router-dom";
import { useArtwork } from "../hooks/useArtwork";
import { useState } from "react";
import AddToGalleryModal from "../components/gallery/AddToGalleryModal";

// ChatGPT was used to assist with the implementation of this page.
export default function ArtworkDetailPage() {
  const { id } = useParams();
  const artworkId = Number(id);

  const { artwork, loading, error } = useArtwork(artworkId);
  const [showGalleryModal, setShowGalleryModal] = useState(false);

  const location = useLocation();
  const from = location.state?.from;

  const backTo =
    typeof from === "string" && from.startsWith("/") && !from.startsWith("//")
      ? from
      : "/";

  if (loading) {
    return (
      <p role="status" className="p-8">
        Loading artwork...
      </p>
    );
  }

  if (error) {
    return (
      <p role="alert" className="p-8">
        Error: {error}
      </p>
    );
  }

  if (!artwork) {
    return <p className="p-8">Artwork not found.</p>;
  }

  const artist = artwork.artist_display?.trim() || "Unknown artist";
  const place = [artwork.city, artwork.country].filter(Boolean).join(", ");

  return (
    <section className="mx-auto w-full max-w-7xl px-6 py-14 sm:px-10 lg:px-16 lg:py-20">
      <Link
        to={backTo}
        className="absolute left-4 top-4 z-10 inline-flex items-center rounded-md border border-[#dedbd8] bg-white/90 px-4 py-2 text-sm text-[#514943] shadow-sm backdrop-blur transition-colors hover:bg-[#f4f1ee] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#80766f] dark:border-[#504b46] dark:bg-[#242321]/90 dark:text-[#e6dfd6] dark:hover:bg-[#302e2a] dark:focus-visible:outline-[#b6aaa0]"
      >
        ← Back
      </Link>

      <div className="grid gap-12 lg:grid-cols-2 lg:items-start lg:gap-20">
        {/* Artwork information */}
        <div className="mt-14 lg:mt-0">
          <div className="flex items-center gap-5">
            <h1 className="font-serif text-5xl leading-tight sm:text-6xl">
              {artwork.title}
            </h1>

            <button
              type="button"
              aria-label="Add artwork to gallery"
              onClick={() => setShowGalleryModal(true)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gray-300 text-2xl font-light text-gray-500 transition cursor-pointer hover:border-gray-500 hover:text-black dark:border-[#504b46] dark:text-gray-300 dark:hover:border-gray-400 dark:hover:text-white"
            >
              <span className="-translate-y-0.75">+</span>
            </button>
          </div>

          <div className="mt-6 flex items-center gap-20 text-sm text-gray-500 dark:text-gray-400 sm:text-base">
            <p>{artist}</p>

            {artwork.date_display && (
              <p className="shrink-0">{artwork.date_display}</p>
            )}
          </div>

          <section className="mt-16 hidden lg:block">
            <h2 className="font-serif text-3xl">Details</h2>

            <div className="mt-4 border-t border-gray-300 dark:border-[#504b46]">
              {artwork.medium && (
                <div className="grid grid-cols-[110px_1fr] gap-6 py-4">
                  <p className="font-medium">Medium</p>
                  <p className="text-gray-500 dark:text-gray-400">
                    {artwork.medium}
                  </p>
                </div>
              )}

              {place && (
                <div className="grid grid-cols-[110px_1fr] gap-6 py-4">
                  <p className="font-medium">Place</p>
                  <p className="text-gray-500 dark:text-gray-400">{place}</p>
                </div>
              )}

              {artwork.culture && (
                <div className="grid grid-cols-[110px_1fr] gap-6 py-4">
                  <p className="font-medium">Culture</p>
                  <p className="text-gray-500 dark:text-gray-400">
                    {artwork.culture}
                  </p>
                </div>
              )}

              {artwork.period && (
                <div className="grid grid-cols-[110px_1fr] gap-6 py-4">
                  <p className="font-medium">Period</p>
                  <p className="text-gray-500 dark:text-gray-400">
                    {artwork.period}
                  </p>
                </div>
              )}

              {artwork.dimensions && (
                <div className="grid grid-cols-[110px_1fr] gap-6 py-4">
                  <p className="font-medium">Dimensions</p>
                  <p className="text-gray-500 dark:text-gray-400">
                    {artwork.dimensions}
                  </p>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Artwork image */}
        <div className="flex justify-center lg:justify-end">
          {artwork.image_url ? (
            <img
              src={artwork.image_url}
              alt={`${artwork.title} by ${artist}`}
              className="h-auto max-h-107.5 w-full max-w-xl bg-[#f5f4f1] object-contain dark:bg-[#302e2a]"
            />
          ) : (
            <div className="flex aspect-4/3 w-full max-w-xl items-center justify-center bg-gray-100 text-gray-500 dark:bg-[#242321] dark:text-gray-400">
              Image unavailable
            </div>
          )}
        </div>
      </div>

      {/* Details */}
      <section className="mt-16 lg:hidden">
        <h2 className="font-serif text-3xl">Details</h2>

        <div className="mt-4 border-t border-gray-300 dark:border-[#504b46]">
          {artwork.medium && (
            <div className="grid grid-cols-[110px_1fr] gap-6 py-4 sm:grid-cols-[200px_1fr]">
              <p className="font-medium">Medium</p>
              <p className="text-gray-500 dark:text-gray-400">
                {artwork.medium}
              </p>
            </div>
          )}

          {place && (
            <div className="grid grid-cols-[110px_1fr] gap-6 py-4 sm:grid-cols-[200px_1fr]">
              <p className="font-medium">Place</p>
              <p className="text-gray-500 dark:text-gray-400">{place}</p>
            </div>
          )}

          {artwork.culture && (
            <div className="grid grid-cols-[110px_1fr] gap-6 py-4 sm:grid-cols-[200px_1fr]">
              <p className="font-medium">Culture</p>
              <p className="text-gray-500 dark:text-gray-400">
                {artwork.culture}
              </p>
            </div>
          )}

          {artwork.period && (
            <div className="grid grid-cols-[110px_1fr] gap-6 py-4 sm:grid-cols-[200px_1fr]">
              <p className="font-medium">Period</p>
              <p className="text-gray-500 dark:text-gray-400">
                {artwork.period}
              </p>
            </div>
          )}

          {artwork.dimensions && (
            <div className="grid grid-cols-[110px_1fr] gap-6 py-4 sm:grid-cols-[200px_1fr]">
              <p className="font-medium">Dimensions</p>
              <p className="text-gray-500 dark:text-gray-400">
                {artwork.dimensions}
              </p>
            </div>
          )}
        </div>
      </section>

      {showGalleryModal && (
        <AddToGalleryModal
          artworkId={artwork.id}
          onClose={() => setShowGalleryModal(false)}
        />
      )}
    </section>
  );
}
