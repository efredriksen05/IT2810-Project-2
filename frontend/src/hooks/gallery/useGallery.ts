import { useQuery } from "@apollo/client/react";
import { useAuthStore } from "../../store/authStore";
import { GET_GALLERY } from "./galleryQueries";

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
    notifyOnNetworkStatusChange: true,
  });

  return {
    gallery: data?.gallery ?? null,
    loading: Boolean(token && id) && loading,
    error: !token ? "You must be logged in" : (error?.message ?? ""),
  };
}
