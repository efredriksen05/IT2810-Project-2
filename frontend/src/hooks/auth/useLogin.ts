import { gql, type TypedDocumentNode } from "@apollo/client";
import { useApolloClient, useMutation } from "@apollo/client/react";
import { useState } from "react";

import type { User } from "../../types/User";
import { useAuthStore } from "../../store/authStore";

type LoginData = {
  login: {
    user: User;
    token: string;
  } | null;
};

type LoginVariables = {
  username: string;
  password: string;
};

const LOGIN_MUTATION: TypedDocumentNode<LoginData, LoginVariables> = gql`
  mutation Login($username: String!, $password: String!) {
    login(username: $username, password: $password) {
      user {
        id
        username
      }
      token
    }
  }
`;

// Handles user login and authentication state
export function useLogin() {
  const client = useApolloClient();
  const setAuth = useAuthStore((state) => state.setAuth);

  const [loginMutation] = useMutation(LOGIN_MUTATION);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function login(username: string, password: string): Promise<boolean> {
    setError("");
    setIsSubmitting(true);

    try {
      const { data } = await loginMutation({
        variables: { username, password },
      });

      if (!data?.login) {
        throw new Error("The server did not return a user.");
      }

      const { user, token } = data.login;

      // Remove cached data from the previous session.
      await client.clearStore();

      // Save the new authenticated user and token.
      setAuth(user, token);

      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      return false;
    } finally {
      setIsSubmitting(false);
    }
  }

  return {
    login,
    isSubmitting,
    error,
  };
}
