import { gql, type TypedDocumentNode } from "@apollo/client";
import { useQuery } from "@apollo/client/react";

type ProfileImagesData = {
  me: {
    profileImage: string | null;
    coverImage: string | null;
  } | null;
};

const GET_PROFILE_IMAGES: TypedDocumentNode<ProfileImagesData> = gql`
  query GetProfileImages {
    me {
      profileImage
      coverImage
    }
  }
`;

// Fetches the user's profile and cover images
export function useProfileImages(token: string | null) {
  const { data, loading } = useQuery(GET_PROFILE_IMAGES, {
    skip: !token,
    fetchPolicy: "cache-first",
  });

  return {
    profileImage: token ? (data?.me?.profileImage ?? null) : null,
    coverImage: token ? (data?.me?.coverImage ?? null) : null,
    isLoadingImages: Boolean(token) && loading,
  };
}
