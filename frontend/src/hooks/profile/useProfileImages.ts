import { useEffect, useState } from "react";

type ProfileImagesResponse = {
  data?: {
    me: {
      profileImage: string | null;
      coverImage: string | null;
    } | null;
  };
  errors?: Array<{ message: string }>;
};

// Fetches the user's profile and cover images
export function useProfileImages(token: string | null) {
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [coverImage, setCoverImage] = useState<string | null>(null);
  const [isLoadingImages, setIsLoadingImages] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function fetchProfileImages() {
      setIsLoadingImages(true);

      const query = `
        query {
          me {
            profileImage
            coverImage
          }
        }
      `;

      try {
        const response = await fetch(`${import.meta.env.BASE_URL}graphql`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token ?? ""}`,
          },
          body: JSON.stringify({ query }),
        });

        if (!response.ok) {
          throw new Error("Could not fetch profile images");
        }

        const result = (await response.json()) as ProfileImagesResponse;

        if (result.errors?.length) {
          throw new Error(result.errors[0].message);
        }

        if (!result.data?.me) {
          throw new Error("The server did not return a user.");
        }

        if (cancelled) return;

        setProfileImage(result.data.me.profileImage);
        setCoverImage(result.data.me.coverImage);
      } catch (error) {
        if (!cancelled) {
          console.error("Error fetching profile images:", error);
        }
      } finally {
        if (!cancelled) {
          setIsLoadingImages(false);
        }
      }
    }

    void fetchProfileImages();

    return () => {
      cancelled = true;
    };
  }, [token]);

  return {
    profileImage,
    coverImage,
    isLoadingImages,
    setProfileImage,
    setCoverImage,
  };
}
