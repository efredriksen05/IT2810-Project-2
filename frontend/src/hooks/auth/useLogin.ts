import { useState } from "react";
import type { User } from "../../types/User";
import { useAuthStore } from "../../store/authStore";

type LoginResponse = {
  data?: {
    login: {
      user: User;
      token: string;
    };
  };
  errors?: Array<{ message: string }>;
};

const LOGIN_MUTATION = `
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
  const setAuth = useAuthStore((state) => state.setAuth);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function login(username: string, password: string): Promise<boolean> {
    setError("");
    setIsSubmitting(true);

    try {
      const response = await fetch(`${import.meta.env.BASE_URL}graphql`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: LOGIN_MUTATION,
          variables: { username, password },
        }),
      });

      if (!response.ok) {
        throw new Error(`Server error (${response.status}).`);
      }

      const result = (await response.json()) as LoginResponse;

      if (result.errors?.length) {
        throw new Error(result.errors[0].message);
      }

      if (!result.data?.login) {
        throw new Error("The server did not return a user.");
      }

      const { user, token } = result.data.login;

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
