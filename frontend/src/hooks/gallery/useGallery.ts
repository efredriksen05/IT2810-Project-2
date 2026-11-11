import { gql, type TypedDocumentNode } from "@apollo/client";
import { useQuery } from "@apollo/client/react";
import type { GalleryPage } from "../../types/Gallery";
import { useAuthStore } from "../../store/authStore";

type GalleryData = {
  gallery: GalleryPage | null;
};

type GalleryVariables = {
  id: string;
  limit: number;
  offset: number;
};

const GET_GALLERY: TypedDocumentNode<GalleryData, GalleryVariables> = gql`
  query GetGallery($id: ID!, $limit: Int!, $offset: Int!) {
    gallery(id: $id, limit: $limit, offset: $offset) {
      id
      title
      totalCount
      artworks {
        id
        title
        artist_display
        image_url
      }
    }
  }
`;

// Fetch and cache paginated gallery details
export function useGallery(id: string, page: number, pageSize = 12) {
  const token = useAuthStore((state) => state.token);

  const { data, loading, error } = useQuery(GET_GALLERY, {
    variables: {
      id,
      limit: pageSize,
      offset: (page - 1) * pageSize,
    },
    skip: !token || !id,
    fetchPolicy: "cache-first",
    notifyOnNetworkStatusChange: true,
  });

  return {
    gallery: data?.gallery ?? null,
    loading: Boolean(token && id) && loading,
    error: !token ? "You must be logged in" : (error?.message ?? ""),
  };
}
