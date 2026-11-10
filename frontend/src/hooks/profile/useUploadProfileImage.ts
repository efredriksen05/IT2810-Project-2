import { useState, type ChangeEvent } from "react";

type ImageType = "profile" | "cover";

type UploadResponse = {
  data?: {
    updateProfileImage?: {
      profileImage: string | null;
    };
    updateCoverImage?: {
      coverImage: string | null;
    };
  };
  errors?: Array<{ message: string }>;
};

const mutations = {
  profile: `
    mutation UpdateProfileImage($image: String!) {
      updateProfileImage(image: $image) {
        profileImage
      }
    }
  `,
  cover: `
    mutation UpdateCoverImage($image: String!) {
      updateCoverImage(image: $image) {
        coverImage
      }
    }
  `,
};

// Validates and uploads profile or cover images
export function useUploadProfileImage(token: string | null) {
  const [isUploading, setIsUploading] = useState(false);

  async function uploadImage(
    event: ChangeEvent<HTMLInputElement>,
    type: ImageType,
  ): Promise<string | null> {
    const file = event.target.files?.[0];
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

      const response = await fetch(`${import.meta.env.BASE_URL}graphql`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token ?? ""}`,
        },
        body: JSON.stringify({
          query: mutations[type],
          variables: { image },
        }),
      });

      if (!response.ok) {
        throw new Error(`Could not upload ${type} image`);
      }

      const result = (await response.json()) as UploadResponse;

      if (result.errors?.length) {
        throw new Error(result.errors[0].message);
      }

      const imageUrl =
        type === "profile"
          ? result.data?.updateProfileImage?.profileImage
          : result.data?.updateCoverImage?.coverImage;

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

  return { uploadImage, isUploading };
}
