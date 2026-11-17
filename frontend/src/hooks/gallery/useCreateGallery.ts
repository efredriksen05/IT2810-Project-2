import { gql } from "@apollo/client";
import { useMutation } from "@apollo/client/react";
import type { Gallery } from "../../types/Gallery";

type CreateGalleryData = {
  createGallery: Gallery;
};

type CreateGalleryVariables = {
  title: string;
};

const CREATE_GALLERY = gql`
  mutation CreateGallery($title: String!) {
    createGallery(title: $title) {
      id
      userId
      title
      artworkIds
    }
  }
`;

// Create a gallery and refresh the gallery list
export function useCreateGallery() {
  const [createGalleryMutation, { loading }] = useMutation<
    CreateGalleryData,
    CreateGalleryVariables
  >(CREATE_GALLERY, {
    refetchQueries: ["GetMyGalleries"],
    awaitRefetchQueries: true,
  });

  async function createGallery(title: string): Promise<Gallery> {
    const { data } = await createGalleryMutation({
      variables: { title: title.trim() },
    });

    if (!data?.createGallery) {
      throw new Error("Gallery was not created");
    }

    return data.createGallery;
  }

  return {
    createGallery,
    isCreating: loading,
  };
}
