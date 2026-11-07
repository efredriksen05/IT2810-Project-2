import { Link, useParams, useNavigate } from "react-router-dom";
import { useGallery } from "../hooks/useGallery";
import { useRemoveArtworkFromGallery } from "../hooks/useRemoveArtworkFromGallery";
import { useRenameGallery } from "../hooks/useRenameGallery";
import { useDeleteGallery } from "../hooks/useDeleteGallery";
import DeleteGalleryDialog from "../components/DeleteGalleryDialog";
import type { Artwork } from "../types/Artwork";
import { useState, useEffect } from "react";
import { Trash2, Pencil } from "lucide-react";
import ArtworkGrid from "../components/ArtworkGrid";
import Pagination from "../components/Pagination";

export default function GalleryPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const { deleteGallery, deleting, error: deleteError } = useDeleteGallery();
  const [page, setPage] = useState(1);
  const pageSize = 12;

  const [refreshKey, setRefreshKey] = useState(0);
  const [successMessage, setSuccessMessage] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [titleInput, setTitleInput] = useState("");
  const [isRenaming, setIsRenaming] = useState(false);

  const { renameGallery, renaming, error: renameError } = useRenameGallery();

  const { gallery, loading, error } = useGallery(
    id,
    page,
    pageSize,
    refreshKey,
  );

  const {
    removeArtwork,
    removingId,
    error: removeError,
  } = useRemoveArtworkFromGallery();
  const totalPages = Math.ceil((gallery?.totalCount ?? 0) / pageSize);

  useEffect(() => {
    if (!successMessage) return;

    const timer = window.setTimeout(() => {
      setSuccessMessage("");
    }, 6000);

    return () => window.clearTimeout(timer);
  }, [successMessage]);

  function handleToggleEditing() {
    setIsRenaming(false);
    setIsEditing((current) => !current);
  }

  function handleStartRenaming() {
    if (!gallery) return;

    setTitleInput(gallery.title);
    setIsRenaming(true);
  }

  function handleCancelRenaming() {
    setIsRenaming(false);
  }

  async function handleRename() {
    setSuccessMessage("");

    const updatedGallery = await renameGallery(id, titleInput);

    if (!updatedGallery) return;
    setIsRenaming(false);

    setTitleInput(updatedGallery.title);
    setRefreshKey((current) => current + 1);
    setSuccessMessage("Gallery name updated.");
  }

  async function handleDeleteGallery() {
    const deletedId = await deleteGallery(id);

    if (!deletedId) return;

    navigate("/profile", {
      replace: true,
      state: { successMessage: "Gallery deleted." },
    });
  }

  async function handleRemove(artwork: Artwork) {
    setSuccessMessage("");

    const updatedGallery = await removeArtwork(id, artwork.id);

    if (!updatedGallery) return;

    const lastPage = Math.max(
      1,
      Math.ceil(updatedGallery.artworkIds.length / pageSize),
    );

    setPage((currentPage) => Math.min(currentPage, lastPage));
    setRefreshKey((current) => current + 1);
    setSuccessMessage(`"${artwork.title}" was removed from this gallery.`);
  }

  return (
    <section className="relative w-full px-4 pb-12 pt-24 sm:px-8 lg:px-16">
      <Link
        to="/profile"
        className="absolute left-4 top-4 inline-flex items-center rounded-md border border-[#dedbd8] bg-white/90 px-4 py-2 text-sm text-[#514943] shadow-sm backdrop-blur transition-colors hover:bg-[#f4f1ee] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#80766f] dark:border-[#504b46] dark:bg-[#242321]/90 dark:text-[#e6dfd6] dark:hover:bg-[#302e2a] dark:focus-visible:outline-[#b6aaa0]"
      >
        ← Back to profile
      </Link>

      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed bottom-8 left-4 right-4 z-50 sm:bottom-12 sm:left-auto sm:right-8 sm:w-full sm:max-w-md"
      >
        {successMessage && (
          <p className="rounded-lg border border-gray-300 bg-white px-5 py-4 text-base leading-relaxed text-gray-800 shadow-lg">
            {successMessage}
          </p>
        )}
      </div>

      {removeError && (
        <p role="alert" className="my-4 text-sm text-red-700">
          Could not remove artwork: {removeError}
        </p>
      )}

      {loading ? (
        <p role="status" aria-label="Gallery loading" className="mt-6">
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
            <div className="min-w-0 flex-1">
              {isRenaming ? (
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    void handleRename();
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Escape" && !renaming) {
                      event.preventDefault();
                      handleCancelRenaming();
                    }
                  }}
                  className="flex max-w-xl flex-wrap items-center gap-3"
                >
                  <label htmlFor="gallery-title" className="sr-only">
                    Gallery name
                  </label>

                  <input
                    ref={(input) => input?.focus()}
                    id="gallery-title"
                    name="title"
                    type="text"
                    value={titleInput}
                    onChange={(event) => setTitleInput(event.target.value)}
                    required
                    disabled={renaming}
                    className="min-h-11 w-full rounded border border-gray-300 bg-white px-3 py-2 font-serif text-3xl text-gray-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 disabled:opacity-50 dark:border-[#504b46] dark:bg-[#242321] dark:text-[#e6dfd6] sm:text-4xl"
                  />

                  <button
                    type="submit"
                    disabled={renaming || !titleInput.trim()}
                    className="min-h-11 cursor-pointer rounded border border-gray-300 px-4 py-2 text-sm hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-[#302e2a]"
                  >
                    {renaming ? "Saving..." : "Save"}
                  </button>

                  <button
                    type="button"
                    onClick={handleCancelRenaming}
                    disabled={renaming}
                    className="min-h-11 cursor-pointer rounded border border-gray-300 px-4 py-2 text-sm hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 disabled:opacity-50 dark:hover:bg-[#302e2a]"
                  >
                    Cancel
                  </button>
                </form>
              ) : (
                <div className="flex items-center gap-3">
                  <h1 className="min-w-0 break-words font-serif text-4xl font-normal leading-tight sm:text-5xl">
                    {gallery.title}
                  </h1>

                  {isEditing && (
                    <button
                      type="button"
                      onClick={handleStartRenaming}
                      aria-label="Rename gallery"
                      title="Rename gallery"
                      className="inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-gray-600 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:text-gray-300 dark:hover:bg-[#302e2a]"
                    >
                      <Pencil size={20} aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}

              {isRenaming && renameError && (
                <p
                  role="alert"
                  className="mt-3 text-sm text-red-700 dark:text-red-400"
                >
                  Could not rename gallery: {renameError}
                </p>
              )}
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-4">
              <p className="shrink-0 text-sm text-gray-600 sm:pb-1 sm:text-base">
                {gallery.totalCount}{" "}
                {gallery.totalCount === 1 ? "artwork" : "artworks"}
              </p>

              <button
                type="button"
                onClick={handleToggleEditing}
                disabled={renaming}
                aria-pressed={isEditing}
                className="min-h-11 cursor-pointer rounded border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700"
              >
                {isEditing ? "Done" : "Edit gallery"}
              </button>
            </div>
          </header>

          {isEditing && (
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Removing an artwork saves immediately and only removes it from
                this gallery.
              </p>

              <button
                type="button"
                onClick={() => setShowDeleteDialog(true)}
                disabled={renaming || removingId !== null}
                className="min-h-11 shrink-0 cursor-pointer self-start rounded border border-red-300 px-4 py-2 text-sm text-red-700 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950"
              >
                Delete gallery
              </button>
            </div>
          )}

          {gallery.totalCount === 0 ? (
            <p className="mt-8 text-gray-600 dark:text-gray-400">
              This gallery has no artworks yet.
            </p>
          ) : (
            <>
              <div className="[&_.artwork-grid]:!mx-0">
                <ArtworkGrid
                  artworks={gallery.artworks}
                  showGalleryActions={false}
                  renderAction={
                    isEditing
                      ? (artwork) => (
                          <button
                            type="button"
                            onClick={() => void handleRemove(artwork)}
                            disabled={removingId !== null}
                            aria-label={`Remove ${artwork.title} from this gallery`}
                            title="Remove from this gallery"
                            className="absolute right-3 top-3 z-10 inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full border border-gray-300 bg-white text-gray-600 shadow-sm hover:border-red-300 hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 disabled:cursor-wait disabled:opacity-50"
                          >
                            {removingId === artwork.id ? (
                              <span className="px-2 text-sm">Removing...</span>
                            ) : (
                              <Trash2 size={18} aria-hidden="true" />
                            )}
                          </button>
                        )
                      : undefined
                  }
                />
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
      {showDeleteDialog && gallery && (
        <DeleteGalleryDialog
          title={gallery.title}
          deleting={deleting}
          error={deleteError}
          onCancel={() => setShowDeleteDialog(false)}
          onConfirm={() => void handleDeleteGallery()}
        />
      )}
    </section>
  );
}
