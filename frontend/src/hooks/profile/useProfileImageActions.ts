import { useMutation } from "@apollo/client/react";
import { useState } from "react";
import {
  UPDATE_PROFILE_IMAGE,
  UPDATE_COVER_IMAGE,
} from "./profileImageMutations";
import { GET_PROFILE_IMAGES } from "./useProfileImages";
import {
  readImageAsDataUrl,
  validateProfileImage,
} from "../../utils/profileImages";

type ImageType = "profile" | "cover";
const mutationOptions = {
  refetchQueries: [GET_PROFILE_IMAGES],
  awaitRefetchQueries: true,
};

// Saves or removes profile images and refreshes the cached profile query.
export function useProfileImageActions(token: string | null) {
  const [isUpdating, setIsUpdating] = useState(false);
  const [removalError, setRemovalError] = useState("");
  const [updateProfileImage] = useMutation(
    UPDATE_PROFILE_IMAGE,
    mutationOptions,
  );
  const [updateCoverImage] = useMutation(UPDATE_COVER_IMAGE, mutationOptions);

  async function saveImage(
    type: ImageType,
    image: string | null,
  ): Promise<string | null> {
    if (!token) throw new Error("You must be logged in");
    let savedImage: string | null | undefined;
    if (type === "profile") {
      const { data } = await updateProfileImage({ variables: { image } });
      savedImage = data?.updateProfileImage?.profileImage;
    } else {
      const { data } = await updateCoverImage({ variables: { image } });
      savedImage = data?.updateCoverImage?.coverImage;
    }
    if (image === null) {
      if (savedImage !== null) throw new Error("The image was not removed");
      return null;
    }
    if (!savedImage) throw new Error("The image was not saved");
    return savedImage;
  }

  async function uploadImage(
    file: File,
    type: ImageType,
  ): Promise<string | null> {
    setRemovalError("");
    const validationError = validateProfileImage(file);
    if (validationError) {
      alert(validationError);
      return null;
    }
    setIsUpdating(true);
    try {
      // Check before reading the file as well as before saving it.
      if (!token) throw new Error("You must be logged in");
      return await saveImage(type, await readImageAsDataUrl(file));
    } catch (error) {
      console.error(`Error uploading ${type} image:`, error);
      alert(`Could not save ${type} image`);
      return null;
    } finally {
      setIsUpdating(false);
    }
  }

  async function removeImage(type: ImageType): Promise<boolean> {
    setRemovalError("");
    setIsUpdating(true);
    try {
      await saveImage(type, null);
      return true;
    } catch {
      setRemovalError(`Could not remove ${type} image. Please try again.`);
      return false;
    } finally {
      setIsUpdating(false);
    }
  }

  return { uploadImage, removeImage, isUpdating, removalError };
}
