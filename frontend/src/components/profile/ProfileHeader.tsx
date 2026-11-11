import { Link } from "react-router-dom";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import {
  ArrowLeft,
  Ellipsis,
  LogOut,
  Pencil,
  UserRound,
  X,
} from "lucide-react";

type ProfileHeaderProps = {
  username: string;
  coverColor: string;
  coverImage: string | null;
  profileImage: string | null;
  isLoadingImages: boolean;
  isUpdatingImages: boolean;
  imageError?: string;
  onLogout: () => void;
  onRemoveCoverImage: () => void;
  onRemoveProfileImage: () => void;
  onCoverImageChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onProfileImageChange: (event: ChangeEvent<HTMLInputElement>) => void;
};

const actionClass =
  "cursor-pointer rounded-md px-3 py-2 text-sm text-[#514943] transition-colors hover:bg-[#f4f1ee] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#80766f] disabled:opacity-50 dark:text-[#e6dfd6] dark:hover:bg-[#302e2a]";

export default function ProfileHeader({
  username,
  coverColor,
  coverImage,
  profileImage,
  isLoadingImages,
  isUpdatingImages,
  imageError,
  onLogout,
  onRemoveCoverImage,
  onRemoveProfileImage,
  onCoverImageChange,
  onProfileImageChange,
}: ProfileHeaderProps) {
  const coverInputRef = useRef<HTMLInputElement>(null);
  const profileInputRef = useRef<HTMLInputElement>(null);
  const editDialogRef = useRef<HTMLDialogElement>(null);
  const optionsRef = useRef<HTMLDivElement>(null);
  const optionsButtonRef = useRef<HTMLButtonElement>(null);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const busy = isUpdatingImages || isLoadingImages;

  useEffect(() => {
    if (!optionsOpen) return;
    function dismiss(event: PointerEvent) {
      if (!optionsRef.current?.contains(event.target as Node))
        setOptionsOpen(false);
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [optionsOpen]);

  return (
    <>
      <div
        className="group/cover cover relative h-50 w-full"
        style={{ backgroundColor: isLoadingImages ? "#D1D5DB" : coverColor }}
      >
        <Link
          to="/"
          aria-label="Back to catalogue"
          className="absolute left-4 top-4 z-20 inline-flex items-center rounded-full border border-[#dedbd8] bg-white/90 p-3 text-sm text-[#514943] shadow-sm backdrop-blur transition-[opacity,background-color] opacity-0 group-hover/cover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 hover:bg-[#f4f1ee] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#80766f] dark:border-[#504b46] dark:bg-[#242321]/90 dark:text-[#e6dfd6] dark:hover:bg-[#302e2a] dark:focus-visible:outline-[#b6aaa0]"
        >
          <ArrowLeft size={18} aria-hidden="true" />
        </Link>
        {isLoadingImages ? (
          <div className="h-full w-full animate-pulse bg-gray-300" />
        ) : (
          coverImage && (
            <img
              src={coverImage}
              alt="Cover"
              className="h-full w-full object-cover"
            />
          )
        )}
        <button
          type="button"
          disabled={busy}
          aria-label="Change cover image"
          onClick={() => coverInputRef.current?.click()}
          className="absolute right-4 top-4 z-20 grid size-11 cursor-pointer place-items-center rounded-full bg-white text-gray-700 opacity-0 shadow-sm transition-opacity hover:bg-gray-100 focus:opacity-100 group-hover/cover:opacity-100 group-focus-within/cover:opacity-100 [@media(hover:none)]:opacity-100 dark:bg-[#242321] dark:text-gray-200 dark:hover:bg-[#35322e]"
        >
          <Pencil size={18} strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>

      <div className="picture-and-username relative z-10 -mt-16 flex flex-col items-center gap-3 px-4 sm:ml-20 sm:flex-row sm:gap-6 sm:px-0">
        <button
          type="button"
          disabled={busy}
          aria-label="Change profile image"
          onClick={() => profileInputRef.current?.click()}
          className="group/profile profile-pic relative block h-44 w-44 shrink-0 cursor-pointer rounded-full border-4 border-white bg-gray-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 dark:border-[#171615] dark:focus-visible:outline-white"
        >
          {isLoadingImages ? (
            <span className="block h-full w-full animate-pulse rounded-full bg-gray-300" />
          ) : profileImage ? (
            <img
              src={profileImage}
              alt=""
              className="h-full w-full rounded-full object-cover"
            />
          ) : (
            <UserRound
              aria-hidden="true"
              className="m-auto size-16 text-gray-500"
              strokeWidth={1.25}
            />
          )}
          {!isLoadingImages && (
            <span
              aria-hidden="true"
              className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-full bg-black/40 text-sm text-white opacity-0 transition-opacity group-hover/profile:opacity-100 group-focus-visible/profile:opacity-100 [@media(hover:none)]:opacity-100"
            >
              <Pencil size={20} strokeWidth={1.75} />
              Change profile image
            </span>
          )}
        </button>

        <div className="flex min-w-0 max-w-full items-center gap-3 sm:mt-16">
          <h1 className="min-w-0 wrap-anywhere text-center text-3xl font-bold sm:text-left sm:text-4xl">
            {username}
          </h1>
          <div
            ref={optionsRef}
            className="relative shrink-0"
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget))
                setOptionsOpen(false);
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setOptionsOpen(false);
                optionsButtonRef.current?.focus();
              }
            }}
          >
            <button
              ref={optionsButtonRef}
              type="button"
              aria-label="Profile options"
              aria-expanded={optionsOpen}
              aria-controls="profile-options"
              onClick={() => setOptionsOpen(!optionsOpen)}
              className={`${actionClass} grid size-10 place-items-center rounded-full p-0`}
            >
              <Ellipsis size={22} aria-hidden="true" />
            </button>
            {optionsOpen && (
              <div
                id="profile-options"
                className="absolute right-0 top-12 z-30 w-44 rounded-xl border border-[#dedbd8] bg-white p-1.5 shadow-lg dark:border-[#504b46] dark:bg-[#242321]"
              >
                <button
                  type="button"
                  onClick={() => {
                    editDialogRef.current?.showModal();
                    setOptionsOpen(false);
                  }}
                  className={`${actionClass} flex w-full items-center gap-3 text-left`}
                >
                  <Pencil size={16} aria-hidden="true" />
                  Edit profile
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  className={`${actionClass} flex w-full items-center gap-3 text-left`}
                >
                  <LogOut size={16} aria-hidden="true" />
                  Log out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <dialog
        ref={editDialogRef}
        aria-labelledby="edit-profile-title"
        onClose={() => optionsButtonRef.current?.focus()}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-6 text-[#292624] shadow-xl backdrop:bg-black/40 dark:bg-[#242321] dark:text-[#f3f0ea]"
      >
        <div className="mb-6 flex items-center justify-between gap-4">
          <h2 id="edit-profile-title" className="text-xl font-semibold">
            Edit profile
          </h2>
          <button
            type="button"
            aria-label="Close edit profile"
            onClick={() => editDialogRef.current?.close()}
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
              className="flex items-center justify-between gap-3 border-t border-[#dedbd8] py-4 dark:border-[#504b46]"
            >
              <span className="text-sm font-medium">
                {type === "profile" ? "Profile image" : "Cover image"}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={busy}
                  aria-label={`Upload ${type} image`}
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
          <p
            role="alert"
            className="mt-3 text-sm text-red-600 dark:text-red-400"
          >
            {imageError}
          </p>
        )}
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={() => editDialogRef.current?.close()}
            className={`${actionClass} border border-[#dedbd8] dark:border-[#504b46]`}
          >
            Done
          </button>
        </div>
        <input
          disabled={busy}
          ref={coverInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={onCoverImageChange}
          className="hidden"
        />
        <input
          disabled={busy}
          ref={profileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={onProfileImageChange}
          className="hidden"
        />
      </dialog>
    </>
  );
}
