import { useRef, type ChangeEvent } from "react";
import { Pencil } from "lucide-react";

type ProfileHeaderProps = {
  username: string;
  coverColor: string;
  coverImage: string | null;
  profileImage: string | null;
  isLoadingImages: boolean;
  onCoverImageChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onProfileImageChange: (event: ChangeEvent<HTMLInputElement>) => void;
};

// Displays the user's cover image, profile image and username
export default function ProfileHeader({
  username,
  coverColor,
  coverImage,
  profileImage,
  isLoadingImages,
  onCoverImageChange,
  onProfileImageChange,
}: ProfileHeaderProps) {
  const coverInputRef = useRef<HTMLInputElement>(null);
  const profileInputRef = useRef<HTMLInputElement>(null);
  return (
    <>
      <div
        className="group cover relative h-50 w-full"
        style={{
          backgroundColor: isLoadingImages ? "#D1D5DB" : coverColor,
        }}
      >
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

        <label
          htmlFor="cover-image-input"
          className="absolute bottom-4 right-4 z-20 cursor-pointer rounded-full bg-white px-4 py-2 text-sm text-gray-700 opacity-0 shadow-sm transition-opacity duration-200 group-hover:opacity-100 hover:bg-gray-100 dark:bg-[#242321] dark:text-gray-200 dark:hover:bg-[#35322e]"
        >
          Change
        </label>

        <button
          type="button"
          onClick={() => coverInputRef.current?.click()}
          className="absolute bottom-4 right-4 z-20 cursor-pointer rounded-full bg-white px-4 py-2 text-sm text-gray-700 shadow-sm hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 dark:bg-[#242321] dark:text-gray-200 dark:hover:bg-[#35322e] dark:focus-visible:outline-white"
        >
          Change cover image
        </button>

        <input
          ref={coverInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={onCoverImageChange}
          className="hidden"
        />
      </div>

      <div className="picture-and-username relative z-10 -mt-16 ml-20 flex items-center gap-6">
        <button
          type="button"
          aria-label="Change profile image"
          onClick={() => profileInputRef.current?.click()}
          className="profile-pic relative block h-44 w-44 shrink-0 cursor-pointer rounded-full border-4 border-white bg-gray-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 dark:border-[#171615] dark:focus-visible:outline-white"
        >
          {isLoadingImages ? (
            <span className="block h-full w-full animate-pulse bg-gray-300" />
          ) : profileImage ? (
            <>
              <img
                src={profileImage}
                alt=""
                className="h-full w-full rounded-full object-cover"
              />
              <span aria-hidden="true" className="absolute bottom-2 right-2 grid size-9 place-items-center rounded-full border border-[#dedbd8] bg-white text-[#514943] shadow-sm dark:border-[#504b46] dark:bg-[#242321] dark:text-[#e6dfd6]">
                <Pencil size={16} strokeWidth={1.75} />
              </span>
            </>
          ) : (
            <span className="flex h-full w-full items-center justify-center rounded-full text-sm text-gray-800">
              Change profile image
            </span>
          )}
        </button>

        <input
          ref={profileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={onProfileImageChange}
          className="hidden"
        />

        <h1 className="font-bold text-4xl mt-16">{username}</h1>
      </div>
    </>
  );
}
