import { Link } from "react-router-dom";
import { useRef, useState, type ChangeEvent, type Ref } from "react";
import { ArrowLeft, Pencil, UserRound } from "lucide-react";
import DeleteAccountDialog from "./DeleteAccountDialog";
import EditProfileDialog from "./EditProfileDialog";
import ProfileOptionsMenu from "./ProfileOptionsMenu";
import { isTestUser } from "../../lib/testUser";

type ProfileHeaderProps = {
  headingRef?: Ref<HTMLHeadingElement>;
  username: string;
  coverColor: string;
  coverImage: string | null;
  profileImage: string | null;
  isLoadingImages: boolean;
  isUpdatingImages: boolean;
  imageError?: string;
  onLogout: () => void;
  onDeleteAccount: () => void;
  deletingAccount?: boolean;
  accountError?: string;
  onRemoveCoverImage: () => void;
  onRemoveProfileImage: () => void;
  onCoverImageChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onProfileImageChange: (event: ChangeEvent<HTMLInputElement>) => void;
};

// The cover, profile picture and name at the top of the profile, with the
// options menu and the dialogs for editing the profile and deleting the account
export default function ProfileHeader({
  headingRef,
  username,
  coverColor,
  coverImage,
  profileImage,
  isLoadingImages,
  isUpdatingImages,
  imageError,
  onLogout,
  onDeleteAccount,
  deletingAccount = false,
  accountError = "",
  onRemoveCoverImage,
  onRemoveProfileImage,
  onCoverImageChange,
  onProfileImageChange,
}: ProfileHeaderProps) {
  const coverInputRef = useRef<HTMLInputElement>(null);
  const profileInputRef = useRef<HTMLInputElement>(null);
  const editDialogRef = useRef<HTMLDialogElement>(null);
  const optionsButtonRef = useRef<HTMLButtonElement>(null);
  const [showDeleteAccount, setShowDeleteAccount] = useState(false);
  // Image buttons are disabled while images load or save, so two uploads
  // cannot overwrite each other
  const busy = isUpdatingImages || isLoadingImages;

  return (
    <>
      {/* The buttons on the cover appear on hover or keyboard focus, and are
          always shown on touch screens where there is no hover */}
      <div
        className="group/cover cover relative h-50 w-full"
        style={{ backgroundColor: isLoadingImages ? "#D1D5DB" : coverColor }}
      >
        <Link
          to="/"
          aria-label="Back to catalogue"
          className="absolute left-6 top-6 z-20 inline-flex items-center rounded-full border border-[#dedbd8] bg-white/90 p-3 text-sm text-[#514943] shadow-sm backdrop-blur transition-[opacity,background-color] opacity-0 group-hover/cover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 hover:bg-[#f4f1ee] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:border-[#504b46] dark:bg-[#242321]/90 dark:text-[#e6dfd6] dark:hover:bg-[#302e2a] dark:focus-visible:outline-[#e6dfd6]"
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
        {/* Opens the hidden file input in the edit dialog */}
        <button
          type="button"
          disabled={busy}
          aria-label="Change cover image"
          onClick={() => coverInputRef.current?.click()}
          className="absolute right-4 top-4 z-20 px-4 py-3 text-sm grid cursor-pointer place-items-center rounded-full bg-white text-gray-700 opacity-0 shadow-sm transition-opacity hover:bg-gray-100 focus:opacity-100 group-hover/cover:opacity-100 group-focus-within/cover:opacity-100 [@media(hover:none)]:opacity-100 dark:bg-[#242321] dark:text-gray-200 dark:hover:bg-[#35322e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-[#e6dfd6]"
        >
          Change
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
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="min-w-0 wrap-anywhere text-center text-3xl font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-[#e6dfd6] sm:text-left sm:text-4xl"
          >
            {username}
          </h1>
          <ProfileOptionsMenu
            buttonRef={optionsButtonRef}
            onEdit={() => editDialogRef.current?.showModal()}
            onLogout={onLogout}
            // The shared test account cannot be deleted, so the option is hidden
            onDeleteAccount={
              isTestUser(username)
                ? undefined
                : () => setShowDeleteAccount(true)
            }
          />
        </div>
      </div>

      {showDeleteAccount && (
        <DeleteAccountDialog
          deleting={deletingAccount}
          error={accountError}
          // Returns focus to the menu button the dialog was opened from
          onCancel={() => {
            setShowDeleteAccount(false);
            optionsButtonRef.current?.focus();
          }}
          onConfirm={onDeleteAccount}
        />
      )}

      <EditProfileDialog
        dialogRef={editDialogRef}
        coverInputRef={coverInputRef}
        profileInputRef={profileInputRef}
        coverImage={coverImage}
        profileImage={profileImage}
        busy={busy}
        imageError={imageError}
        onClose={() => optionsButtonRef.current?.focus()}
        onRemoveCoverImage={onRemoveCoverImage}
        onRemoveProfileImage={onRemoveProfileImage}
        onCoverImageChange={onCoverImageChange}
        onProfileImageChange={onProfileImageChange}
      />
    </>
  );
}
