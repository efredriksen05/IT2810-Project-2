import { useState } from "react";
import type { User } from "../../types/User";
import { useAuthStore } from "../../store/authStore";

type RegisterResponse = {
  data?: { register?: User };
  errors?: Array<{ message: string }>;
};

type LoginResponse = {
  data?: {
    login: {
      user: User;
      token: string;
    };
  };
  errors?: Array<{ message: string }>;
};

const REGISTER_MUTATION = `
  mutation Register($username: String!, $password: String!) {
    register(username: $username, password: $password) {
      id
      username
    }
  }
`;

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

// Handles account registration and automatic login
export function useRegister() {
  const setAuth = useAuthStore((state) => state.setAuth);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function register(
    username: string,
    password: string,
  ): Promise<boolean> {
    setError("");
    setIsSubmitting(true);

    try {
      const response = await fetch(`${import.meta.env.BASE_URL}graphql`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: REGISTER_MUTATION,
          variables: { username, password },
        }),
      });

      if (!response.ok) {
        throw new Error(`Server error (${response.status}).`);
      }

      const result = (await response.json()) as RegisterResponse;

      if (result.errors?.length) {
        throw new Error(result.errors[0].message);
      }

      if (!result.data?.register) {
        throw new Error("The server did not return the new account.");
      }

      const loginResponse = await fetch(`${import.meta.env.BASE_URL}graphql`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: LOGIN_MUTATION,
          variables: { username, password },
        }),
      });

      if (!loginResponse.ok) {
        throw new Error(
          `Account created, but automatic login failed (server error ${loginResponse.status}). Please log in manually.`,
        );
      }

      const loginResult = (await loginResponse.json()) as LoginResponse;

      if (loginResult.errors?.length || !loginResult.data?.login) {
        throw new Error(
          "Account created, but automatic login failed. Please log in manually.",
        );
      }

      const { user, token } = loginResult.data.login;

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
