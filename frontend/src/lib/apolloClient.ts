import { ApolloClient, HttpLink, InMemoryCache } from "@apollo/client";
import { useAuthStore } from "../store/authStore";

// Track authentication changes, including logout and account switching
let authVersion = 0;

export function invalidateApolloAuthSession() {
  authVersion += 1;
}

// Add authentication headers and reject responses from old sessions
function fetchWithAuth(
  uri: RequestInfo | URL,
  options?: RequestInit,
): Promise<Response> {
  const token = useAuthStore.getState().token;
  const requestAuthVersion = authVersion;

  const headers = new Headers(options?.headers);

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  } else {
    headers.delete("Authorization");
  }

  return fetch(uri, {
    ...options,
    headers,
  }).then((response) => {
    if (requestAuthVersion !== authVersion) {
      throw new Error("Authentication changed during the request");
    }

    return response;
  });
}

const httpLink = new HttpLink({
  uri: `${import.meta.env.BASE_URL}graphql`,
  fetch: fetchWithAuth,
});

export const apolloClient = new ApolloClient({
  link: httpLink,
  cache: new InMemoryCache({
    typePolicies: {
      GalleryPage: {
        keyFields: false,
      },
    },
  }),
  defaultOptions: {
    watchQuery: {
      fetchPolicy: "cache-first",
    },
  },
});
