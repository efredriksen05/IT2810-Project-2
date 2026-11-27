import { useQuery } from "@apollo/client/react";
import { useAuthStore } from "../../store/authStore";
import { GET_MY_GALLERIES } from "./galleryQueries";

// This hook was implemented with assistance from ChatGPT
// Fetches and caches the logged-in user's galleries
export function useMyGalleries() {
  // Get token
  const token = useAuthStore((state) => state.token);

  // Skip unauthenticated requests
  const { data, loading, error, refetch } = useQuery(GET_MY_GALLERIES, {
    skip: !token,
  });

  // Keep the return values compatible with components using this hook
  const galleries = data?.myGalleries ?? [];
  const isLoading = Boolean(token) && loading;

  // Handles errors
  const errorMessage = !token
    ? "You must be logged in"
    : (error?.message ?? "");

  // Manually refresh gallery data, bypassing the cached result
  function refetchGalleries() {
    if (!token) return;

    void refetch();
  }

  // Return values
  return {
    galleries,
    isLoading,
    error: errorMessage,
    refetchGalleries,
  };
}
