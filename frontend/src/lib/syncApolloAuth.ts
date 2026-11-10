import { apolloClient } from "./apolloClient";
import { useAuthStore } from "../store/authStore";

// Clear cached GraphQL data whenever the authenticated identity changes
export function syncApolloAuth() {
  let previousToken = useAuthStore.getState().token;

  return useAuthStore.subscribe((state) => {
    if (state.token === previousToken) return;

    previousToken = state.token;

    void apolloClient.clearStore();
  });
}
