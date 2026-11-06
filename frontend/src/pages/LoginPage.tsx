import { Link, useNavigate } from "react-router-dom";
import { useState, type SubmitEvent as ReactSubmitEvent } from "react";
import type { User } from "../types/User";
import { useAuthStore } from "../store/authStore";

type LoginResponse = {
  data?: {
    login: {
      user: User;
      token: string;
    };
  };
  errors?: { message: string }[];
};

function Login() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleLogin(event: ReactSubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setIsSubmitting(true);

    const query = `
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

    try {
      const response = await fetch(`${import.meta.env.BASE_URL}graphql`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, variables: { username, password } }),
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
        aria-labelledby="login-heading"
        className="flex w-full items-center justify-center px-6 pb-10 pt-20 md:w-2/5 md:p-8"
      >
        <div className="w-full max-w-sm">
          <Link
            to="/"
            className="absolute left-4 top-4 z-10 inline-flex items-center rounded-md border border-[#dedbd8] bg-white/90 px-4 py-2 text-sm text-[#514943] shadow-sm backdrop-blur transition-colors hover:bg-[#f4f1ee] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#80766f] dark:border-[#504b46] dark:bg-[#242321]/90 dark:text-[#e6dfd6] dark:hover:bg-[#302e2a] dark:focus-visible:outline-[#b6aaa0]"
          >
            ← Back
          </Link>

          <h1 id="login-heading" className="mb-8 text-4xl md:text-5xl">
            Login
          </h1>

          <form onSubmit={handleLogin} className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="username" className="text-sm">
                Username
              </label>
              <input
                id="username"
                name="username"
                type="text"
                autoComplete="username"
                placeholder="Enter your username..."
                value={username}
                onChange={(event) => setUsername(event.target.value)}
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
                autoComplete="current-password"
                placeholder="Enter your password..."
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                className="w-full rounded-lg bg-gray-100 px-4 py-3 text-base text-black outline-none transition placeholder:text-gray-400 hover:bg-gray-200 focus:bg-white focus:ring-2 focus:ring-gray-400 dark:bg-[#292724] dark:text-white dark:hover:bg-[#35322e] dark:focus:bg-[#292724]"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-lg bg-gray-900 py-3 text-white transition hover:bg-gray-700 active:scale-[0.98] disabled:cursor-wait disabled:opacity-60"
            >
              {isSubmitting ? "Logging in..." : "Login"}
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
            Don't have an account?{" "}
            <Link
              to="/create-account"
              className="text-gray-900 underline underline-offset-4 hover:text-gray-600 dark:text-gray-100 dark:hover:text-gray-300"
            >
              Create account
            </Link>
          </p>
        </div>
      </section>

      <aside
        aria-label="Gallery artwork"
        className="relative hidden md:block md:w-3/5"
      >
        <img
          src="https://media.posterstore.com/site_images/69733669233d52fac95e68d0_1552420643_PS53629-5.jpg"
          alt="Artwork displayed on a gallery wall"
          className="absolute inset-0 h-full w-full object-cover"
        />
      </aside>
    </main>
  );
}

export default Login;
