import { Link, useParams, useNavigate } from "react-router-dom";
import { useState } from "react";
import { Trash2 } from "lucide-react";

// Types
import type { Artwork } from "../types/Artwork";

// Components
import GalleryHeader from "../components/gallery/GalleryHeader";
import ArtworkGrid from "../components/artwork/ArtworkGrid";
import Pagination from "../components/Pagination";
import DeleteGalleryDialog from "../components/gallery/DeleteGalleryDialog";

// Hooks
import { useGallery } from "../hooks/gallery/useGallery";
import { useGalleryRename } from "../hooks/gallery/useGalleryRename";
import { useRemoveArtworkFromGallery } from "../hooks/gallery/useRemoveArtworkFromGallery";
import { useDeleteGallery } from "../hooks/gallery/useDeleteGallery";
import { useSuccessMessage } from "../hooks/common/useSuccessMessage";

const PAGE_SIZE = 12;

export default function GalleryPage() {
  // Router
  const { id = "" } = useParams();
  const navigate = useNavigate();

  // State
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [isEditing, setIsEditing] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  // Hooks
  const { successMessage, setSuccessMessage } = useSuccessMessage();
  const { deleteGallery, deleting, error: deleteError } = useDeleteGallery();

  const { gallery, loading, error } = useGallery(
    id,
    page,
    PAGE_SIZE,
    refreshKey,
  );

  const {
    isRenaming,
    setIsRenaming,
    titleInput,
    setTitleInput,
    renaming,
    renameError,
    handleStartRenaming,
    handleCancelRenaming,
    handleRename,
  } = useGalleryRename(id, () => {
    setRefreshKey((current) => current + 1);
    setSuccessMessage("Gallery name updated.");
  });

  const {
    removeArtwork,
    removingId,
    error: removeError,
  } = useRemoveArtworkFromGallery();
  const totalPages = Math.ceil((gallery?.totalCount ?? 0) / PAGE_SIZE);

  // Handlers
  function handleToggleEditing() {
    setIsRenaming(false);
    setIsEditing((current) => !current);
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
      Math.ceil(updatedGallery.artworkIds.length / PAGE_SIZE),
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
          <p className="rounded-lg border border-gray-300 bg-white px-5 py-4 text-base leading-relaxed text-gray-800 shadow-lg dark:border-[#504b46] dark:bg-[#242321] dark:text-[#e6dfd6]">
            {successMessage}
          </p>
        )}
      </div>

      {removeError && (
        <p role="alert" className="my-4 text-sm text-red-700 dark:text-red-400">
          Could not remove artwork: {removeError}
        </p>
      )}

      {loading ? (
        <p role="status" aria-label="Gallery loading" className="mt-6">
          Loading gallery...
        </p>
      ) : error ? (
        <p role="alert" className="mt-6 text-red-700 dark:text-red-400">
          Could not load gallery: {error}
        </p>
      ) : !gallery ? (
        <h1 className="mt-6 text-3xl">Gallery not found</h1>
      ) : (
        <div>
          <GalleryHeader
            title={gallery.title}
            totalCount={gallery.totalCount}
            isEditing={isEditing}
            isRenaming={isRenaming}
            titleInput={titleInput}
            renaming={renaming}
            renameError={renameError}
            onTitleChange={setTitleInput}
            onToggleEditing={handleToggleEditing}
            onStartRenaming={handleStartRenaming}
            onCancelRenaming={handleCancelRenaming}
            onRename={() => {
              setSuccessMessage("");
              void handleRename();
            }}
          />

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
                className="min-h-11 shrink-0 cursor-pointer self-start rounded border border-red-300 px-4 py-2 text-sm text-red-700 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950 dark:focus-visible:outline-red-400"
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
              <div className="[&_.artwork-grid]:mx-0!">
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
                            className="absolute right-3 top-3 z-10 inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full border border-gray-300 bg-white text-gray-600 shadow-sm hover:border-red-300 hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 disabled:cursor-wait disabled:opacity-50 dark:border-[#504b46] dark:bg-[#242321] dark:text-[#e6dfd6] dark:hover:border-red-800 dark:hover:bg-red-950 dark:hover:text-red-300 dark:focus-visible:outline-[#e6dfd6]"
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
