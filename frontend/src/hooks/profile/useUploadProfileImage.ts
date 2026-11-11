import { gql, type TypedDocumentNode } from "@apollo/client";
import { useMutation } from "@apollo/client/react";
import { useState, type ChangeEvent } from "react";

type ImageType = "profile" | "cover";

type UpdateProfileImageData = {
  updateProfileImage: {
    profileImage: string | null;
  } | null;
};

type UpdateCoverImageData = {
  updateCoverImage: {
    coverImage: string | null;
  } | null;
};

type ImageVariables = {
  image: string | null;
};

const UPDATE_PROFILE_IMAGE: TypedDocumentNode<
  UpdateProfileImageData,
  ImageVariables
> = gql`
  mutation UpdateProfileImage($image: String) {
    updateProfileImage(image: $image) {
      profileImage
    }
  }
`;

const UPDATE_COVER_IMAGE: TypedDocumentNode<
  UpdateCoverImageData,
  ImageVariables
> = gql`
  mutation UpdateCoverImage($image: String) {
    updateCoverImage(image: $image) {
      coverImage
    }
  }
`;

// Validates and uploads profile or cover images
export function useUploadProfileImage(token: string | null) {
  const [isUploading, setIsUploading] = useState(false);
  const [removalError, setRemovalError] = useState("");

  const [updateProfileImage] = useMutation(UPDATE_PROFILE_IMAGE, {
    refetchQueries: ["GetProfileImages"],
    awaitRefetchQueries: true,
  });

  const [updateCoverImage] = useMutation(UPDATE_COVER_IMAGE, {
    refetchQueries: ["GetProfileImages"],
    awaitRefetchQueries: true,
  });

  async function uploadImage(
    event: ChangeEvent<HTMLInputElement>,
    type: ImageType,
  ): Promise<string | null> {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return null;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      alert("Please select a JPEG, PNG or WebP image");
      return null;
    }

    if (file.size > 2_000_000) {
      alert("Image must be smaller than 2 MB");
      return null;
    }

    setIsUploading(true);

    try {
      if (!token) {
        throw new Error("You must be logged in");
      }

      const image = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => {
          if (typeof reader.result === "string") {
            resolve(reader.result);
          } else {
            reject(new Error("Could not read image"));
          }
        };

        reader.onerror = () => reject(new Error("Could not read image"));

        reader.readAsDataURL(file);
      });

      let imageUrl: string | null | undefined;

      if (type === "profile") {
        const { data } = await updateProfileImage({
          variables: { image },
        });

        imageUrl = data?.updateProfileImage?.profileImage;
      } else {
        const { data } = await updateCoverImage({
          variables: { image },
        });

        imageUrl = data?.updateCoverImage?.coverImage;
      }

      if (!imageUrl) {
        throw new Error("The server did not return an image.");
      }

      return imageUrl;
    } catch (error) {
      console.error(`Error uploading ${type} image:`, error);
      alert(`Could not save ${type} image`);
      return null;
    } finally {
      setIsUploading(false);
    }
  }

  async function removeImage(type: ImageType): Promise<boolean> {
    setRemovalError("");
    setIsUploading(true);

    try {
      if (!token) throw new Error("You must be logged in");

      if (type === "profile") {
        const { data } = await updateProfileImage({
          variables: { image: null },
        });
        if (
          !data?.updateProfileImage ||
          data.updateProfileImage.profileImage !== null
        ) {
          throw new Error("Profile image was not removed");
        }
      } else {
        const { data } = await updateCoverImage({ variables: { image: null } });
        if (
          !data?.updateCoverImage ||
          data.updateCoverImage.coverImage !== null
        ) {
          throw new Error("Cover image was not removed");
        }
      }
      return true;
    } catch {
      setRemovalError(`Could not remove ${type} image. Please try again.`);
      return false;
    } finally {
      setIsUploading(false);
    }
  }

  return { uploadImage, removeImage, isUploading, removalError };
}
