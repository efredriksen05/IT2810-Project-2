import type { ChangeEvent, RefObject } from "react";
import { X } from "lucide-react";
import { profileActionClass as actionClass } from "./profileStyles";

type EditProfileDialogProps = {
  dialogRef: RefObject<HTMLDialogElement | null>;
  coverInputRef: RefObject<HTMLInputElement | null>;
  profileInputRef: RefObject<HTMLInputElement | null>;
  coverImage: string | null;
  profileImage: string | null;
  busy: boolean;
  imageError?: string;
  onClose: () => void;
  onRemoveCoverImage: () => void;
  onRemoveProfileImage: () => void;
  onCoverImageChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onProfileImageChange: (event: ChangeEvent<HTMLInputElement>) => void;
};

// Dialog for changing or removing the profile and cover image. It stays in the
// page while closed, so the cover and picture buttons can use its file inputs.
export default function EditProfileDialog({
  dialogRef,
  coverInputRef,
  profileInputRef,
  coverImage,
  profileImage,
  busy,
  imageError,
  onClose,
  onRemoveCoverImage,
  onRemoveProfileImage,
  onCoverImageChange,
  onProfileImageChange,
}: EditProfileDialogProps) {
  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="edit-profile-title"
      onClose={onClose}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-6 text-foreground-light shadow-xl backdrop:bg-black/40 dark:bg-surface-dark dark:text-foreground-dark"
    >
      <div className="mb-6 flex items-center justify-between gap-4">
        <h2 id="edit-profile-title" className="text-xl font-semibold">
          Edit profile
        </h2>
        <button
          type="button"
          aria-label="Close edit profile"
          onClick={() => dialogRef.current?.close()}
          className={actionClass}
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      {(["profile", "cover"] as const).map((type) => {
        const image = type === "profile" ? profileImage : coverImage;
        const input = type === "profile" ? profileInputRef : coverInputRef;
        return (
          <div
            key={type}
            className="flex items-center justify-between gap-3 border-t border-border-light py-4 dark:border-border-dark"
          >
            <span className="text-sm font-medium">
              {type === "profile" ? "Profile image" : "Cover image"}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={busy}
                aria-label={`Change ${type} image`}
                onClick={() => input.current?.click()}
                className={actionClass}
              >
                Change
              </button>
              {image && (
                <button
                  type="button"
                  disabled={busy}
                  aria-label={`Remove ${type} image`}
                  onClick={
                    type === "profile"
                      ? onRemoveProfileImage
                      : onRemoveCoverImage
                  }
                  className={`${actionClass} text-red-600 dark:text-red-400`}
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        );
      })}
      {imageError && (
        <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">
          {imageError}
        </p>
      )}
      <div className="mt-4 flex justify-end">
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          className={`${actionClass} border border-border-light dark:border-border-dark`}
        >
          Done
        </button>
      </div>
      {/* Hidden file pickers, opened by the Change buttons so they can be
          styled like the other buttons */}
      <input
        disabled={busy}
        aria-label="Cover image file"
        ref={coverInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={onCoverImageChange}
        className="hidden"
      />
      <input
        disabled={busy}
        aria-label="Profile image file"
        ref={profileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={onProfileImageChange}
        className="hidden"
      />
    </dialog>
  );
}
