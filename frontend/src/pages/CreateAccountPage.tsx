import { useState, type SubmitEvent as ReactSubmitEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { User } from "../types/User";
import { useAuthStore } from "../store/authStore";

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
  errors?: { message: string }[];
};

export default function CreateAccount() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleRegister(event: ReactSubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setIsSubmitting(true);

    const query = `
      mutation Register($username: String!, $password: String!) {
        register(username: $username, password: $password) {
          id
          username
        }
      }
    `;

    try {
      const response = await fetch(`${import.meta.env.BASE_URL}graphql`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, variables: { username, password } }),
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

      const loginQuery = `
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

      const loginResponse = await fetch(`${import.meta.env.BASE_URL}graphql`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: loginQuery,
          variables: { username, password },
        }),
      });

      if (!loginResponse.ok) {
        throw new Error(`Server error (${loginResponse.status}).`);
      }

      const loginResult = (await loginResponse.json()) as LoginResponse;

      if (loginResult.errors?.length) {
        throw new Error(loginResult.errors[0].message);
      }

      if (!loginResult.data?.login) {
        throw new Error("Account was created, but login failed.");
      }

      const { user, token } = loginResult.data.login;

      setAuth(user, token);

      navigate("/profile");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-dvh bg-white text-[#292624] dark:bg-[#171615] dark:text-[#f3f0ea]">
      <section
        aria-labelledby="create-account-heading"
        className="flex w-full items-center justify-center px-6 pb-10 pt-20 md:w-2/5 md:p-8"
      >
        <div className="w-full max-w-sm">
          <Link
            to="/"
            className="absolute left-4 top-4 z-10 inline-flex items-center rounded-md border border-[#dedbd8] bg-white/90 px-4 py-2 text-sm text-[#514943] shadow-sm backdrop-blur transition-colors hover:bg-[#f4f1ee] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#80766f] dark:border-[#504b46] dark:bg-[#242321]/90 dark:text-[#e6dfd6] dark:hover:bg-[#302e2a] dark:focus-visible:outline-[#b6aaa0]"
          >
            ← Back
          </Link>

          <h1 id="create-account-heading" className="mb-8 text-4xl md:text-5xl">
            Create account
          </h1>

          <form onSubmit={handleRegister} className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="username" className="text-sm">
                Username
              </label>
              <input
                id="username"
                name="username"
                type="text"
                autoComplete="username"
                placeholder="Choose a username..."
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                minLength={3}
                maxLength={20}
                required
                className="w-full rounded-lg bg-gray-100 px-4 py-3 text-base text-black outline-none transition placeholder:text-gray-400 hover:bg-gray-200 focus:bg-white focus:ring-2 focus:ring-gray-400 dark:bg-[#292724] dark:text-white dark:hover:bg-[#35322e] dark:focus:bg-[#292724]"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="password" className="text-sm">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                placeholder="Choose a password..."
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                minLength={8}
                maxLength={100}
                required
                className="w-full rounded-lg bg-gray-100 px-4 py-3 text-base text-black outline-none transition placeholder:text-gray-400 hover:bg-gray-200 focus:bg-white focus:ring-2 focus:ring-gray-400 dark:bg-[#292724] dark:text-white dark:hover:bg-[#35322e] dark:focus:bg-[#292724]"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-lg bg-gray-900 py-3 text-white transition hover:bg-gray-700 active:scale-[0.98] disabled:cursor-wait disabled:opacity-60"
            >
              {isSubmitting ? "Creating account..." : "Create account"}
            </button>

            {message && (
              <p
                role="status"
                aria-live="polite"
                className="text-sm text-gray-700 dark:text-gray-300"
              >
                {message}
              </p>
            )}
          </form>

          <p className="mt-6 text-gray-500 dark:text-gray-400">
            Already have an account?{" "}
            <Link
              to="/login"
              className="text-gray-900 underline underline-offset-4 hover:text-gray-600 dark:text-gray-100 dark:hover:text-gray-300"
            >
              Login
            </Link>
          </p>
        </div>
      </section>

      <aside
        aria-label="Gallery artwork"
        className="relative hidden md:block md:w-3/5"
      >
        <img
          src="https://encrypted-tbn1.gstatic.com/images?q=tbn:ANd9GcQUfteD2ooluFe28h35IMSc9Tv0SW3_8sLHwrpZqRSS-Ihl_Pp2"
          alt="Artwork displayed on a gallery wall"
          className="absolute inset-0 h-full w-full object-cover"
        />
      </aside>
    </main>
  );
}
