import { gql, type TypedDocumentNode } from "@apollo/client";

import { useAuthStore } from "../../store/authStore";
import { useQuery } from "@apollo/client/react";
import type { Gallery } from "../../types/Gallery";

// Defines the expected shape of the GraphQL response
type MyGalleriesData = {
  myGalleries: Gallery[];
};

// GraphQL query
const GET_MY_GALLERIES: TypedDocumentNode<MyGalleriesData> = gql`
  query GetMyGalleries {
    myGalleries {
      id
      userId
      title
      artworkIds
    }
  }
`;

// This hook was implemented with assistance from ChatGPT
// Fetches and caches the logged-in user's galleries
export function useMyGalleries() {
  // Get token
  const token = useAuthStore((state) => state.token);

  // Skip unauthenticated requests and reuse cached results when available
  const { data, loading, error, refetch } = useQuery(GET_MY_GALLERIES, {
    skip: !token,
    fetchPolicy: "cache-first",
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
