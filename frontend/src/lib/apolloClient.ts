import { ApolloClient, HttpLink, InMemoryCache } from "@apollo/client";
import { useAuthStore } from "../store/authStore";

const httpLink = new HttpLink({
  uri: `${import.meta.env.BASE_URL}graphql`,

  fetch: (uri, options) => {
    const token = useAuthStore.getState().token;

    const headers = new Headers(options?.headers);

    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    return fetch(uri, {
      ...options,
      headers,
    });
  },
});

export const apolloClient = new ApolloClient({
  link: httpLink,
  cache: new InMemoryCache(),
  defaultOptions: {
    watchQuery: {
      fetchPolicy: "cache-first",
    },
  },
});
