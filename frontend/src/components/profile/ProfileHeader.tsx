import type { ChangeEvent } from "react";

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

        <input
          id="cover-image-input"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={onCoverImageChange}
          className="hidden"
        />
      </div>

      <div className="picture-and-username relative z-10 -mt-16 ml-20 flex items-center gap-6">
        <label className="profile-pic group relative block h-44 w-44 shrink-0 cursor-pointer overflow-hidden rounded-full border-4 border-white bg-gray-300 dark:border-[#171615]">
          {isLoadingImages ? (
            <div className="h-full w-full animate-pulse rounded-full bg-gray-300" />
          ) : profileImage ? (
            <img
              src={profileImage}
              alt="Profile"
              className="h-full w-full rounded-full object-cover"
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-gray-500">
              Choose image
            </span>
          )}

          {/* Hover overlay */}
          <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
            <span className="text-sm font-medium text-white">Change image</span>
          </div>

          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={onProfileImageChange}
            className="hidden"
          />
        </label>

        <h1 className="font-bold text-4xl mt-16">{username}</h1>
      </div>
    </>
  );
}
