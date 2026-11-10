import { apolloClient, invalidateApolloAuthSession } from "./apolloClient";
import { useAuthStore } from "../store/authStore";

// Clear cached GraphQL data when the authentication session changes
export function syncApolloAuth() {
  let previousUserId = useAuthStore.getState().user?.id;
  let previousToken = useAuthStore.getState().token;

  return useAuthStore.subscribe((state) => {
    const currentUserId = state.user?.id;
    const currentToken = state.token;

    if (currentUserId === previousUserId && currentToken === previousToken) {
      return;
    }

    previousUserId = currentUserId;
    previousToken = currentToken;

    // Reject responses from requests started in the previous session
    invalidateApolloAuthSession();

    // Remove cached data without automatically refetching active queries
    void apolloClient.clearStore();
  });
}
