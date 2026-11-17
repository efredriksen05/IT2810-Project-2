import { gql, type TypedDocumentNode } from "@apollo/client";
import { useApolloClient, useMutation } from "@apollo/client/react";
import { useState } from "react";

import type { User } from "../../types/User";
import { useAuthStore } from "../../store/authStore";

type AuthVariables = {
  username: string;
  password: string;
};

type RegisterData = {
  register: User | null;
};

type LoginData = {
  login: {
    user: User;
    token: string;
  } | null;
};

const REGISTER_MUTATION: TypedDocumentNode<RegisterData, AuthVariables> = gql`
  mutation Register($username: String!, $password: String!) {
    register(username: $username, password: $password) {
      id
      username
    }
  }
`;

const LOGIN_MUTATION: TypedDocumentNode<LoginData, AuthVariables> = gql`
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

// Handles account registration and automatic login
export function useRegister() {
  const client = useApolloClient();
  const setAuth = useAuthStore((state) => state.setAuth);

  const [registerMutation] = useMutation(REGISTER_MUTATION);
  const [loginMutation] = useMutation(LOGIN_MUTATION);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function register(
    username: string,
    password: string,
  ): Promise<boolean> {
    setError("");
    setIsSubmitting(true);

    try {
      const { data: registerData } = await registerMutation({
        variables: { username, password },
      });

      if (!registerData?.register) {
        throw new Error("The server did not return the new account.");
      }

      let loginData: LoginData | undefined;

      try {
        const result = await loginMutation({
          variables: { username, password },
        });

        loginData = result.data;
      } catch {
        throw new Error(
          "Account created, but automatic login failed. Please log in manually.",
        );
      }

      if (!loginData?.login) {
        throw new Error(
          "Account created, but automatic login failed. Please log in manually.",
        );
      }

      const { user, token } = loginData.login;

      // Remove cached data from the previous session.
      await client.clearStore();

      // Save the newly authenticated user and token.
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
    register,
    isSubmitting,
    error,
  };
}
