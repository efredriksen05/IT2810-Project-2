import { gql, type TypedDocumentNode } from "@apollo/client";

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

export const UPDATE_PROFILE_IMAGE: TypedDocumentNode<
  UpdateProfileImageData,
  ImageVariables
> = gql`
  mutation UpdateProfileImage($image: String) {
    updateProfileImage(image: $image) {
      profileImage
    }
  }
`;

export const UPDATE_COVER_IMAGE: TypedDocumentNode<
  UpdateCoverImageData,
  ImageVariables
> = gql`
  mutation UpdateCoverImage($image: String) {
    updateCoverImage(image: $image) {
      coverImage
    }
  }
`;
