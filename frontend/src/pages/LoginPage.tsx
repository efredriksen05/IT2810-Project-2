import { Link, useNavigate, useLocation } from "react-router-dom";
import { useRef, useState, type SubmitEvent as ReactSubmitEvent } from "react";
import { getAuthReturnDestination } from "../lib/authReturn";
import { TEST_USER } from "../lib/testUser";
import TestAccountButton from "../components/auth/TestAccountButton";
import BackLink from "../components/BackLink";

// Hooks
import { useLogin } from "../hooks/auth/useLogin";
import { useFocusOnLoad } from "../hooks/common/useFocusOnLoad";
import { usePageTitle } from "../hooks/common/usePageTitle";

function Login() {
  // Router
  const navigate = useNavigate();
  const location = useLocation();

  // States
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  // Hooks
  const { login, isSubmitting, error } = useLogin();
  const headingRef = useRef<HTMLHeadingElement>(null);
  usePageTitle("Log in");
  useFocusOnLoad(headingRef);

  // Handlers
  function continueAfterLogin() {
    const destination = getAuthReturnDestination(location.state);

    navigate(destination.pathname, {
      replace: true,
      state: destination.state,
    });
  }

  async function handleLogin(event: ReactSubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (await login(username, password)) continueAfterLogin();
  }

  return (
    <section className="flex min-h-dvh bg-white text-foreground-light dark:bg-canvas-dark dark:text-foreground-dark">
      <section
        aria-labelledby="login-heading"
        className="flex w-full items-center justify-center px-6 pb-10 pt-20 md:w-2/5 md:p-8"
      >
        <div className="w-full max-w-sm">
          <BackLink to="/" label="Back to catalogue" />

          <h1
            ref={headingRef}
            id="login-heading"
            tabIndex={-1}
            className="mb-8 text-4xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-accent-dark md:text-5xl"
          >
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
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "login-error" : undefined}
                placeholder="Enter your username..."
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                required
                className="w-full rounded-lg border border-input-border-light bg-gray-100 px-4 py-3 text-base text-black transition-[background-color] placeholder:text-gray-600 dark:placeholder:text-gray-400 hover:bg-gray-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-accent-dark focus:bg-white dark:border-input-border-dark dark:bg-input-dark dark:text-white dark:hover:bg-surface-active-dark dark:focus:bg-input-dark"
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
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "login-error" : undefined}
                placeholder="Enter your password..."
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                className="w-full rounded-lg border border-input-border-light bg-gray-100 px-4 py-3 text-base text-black transition-[background-color] placeholder:text-gray-600 dark:placeholder:text-gray-400 hover:bg-gray-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-accent-dark focus:bg-white dark:border-input-border-dark dark:bg-input-dark dark:text-white dark:hover:bg-surface-active-dark dark:focus:bg-input-dark"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-lg bg-gray-900 py-3 text-white transition-[background-color,scale] hover:bg-gray-700 active:scale-[0.98] disabled:cursor-wait disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:bg-accent-dark dark:text-foreground-on-accent dark:hover:bg-foreground-dark dark:focus-visible:outline-accent-dark"
            >
              {isSubmitting ? "Logging in..." : "Login"}
            </button>

            {error && (
              <p
                id="login-error"
                role="alert"
                className="text-sm text-red-700 dark:text-red-400"
              >
                {error}
              </p>
            )}
          </form>

          <div className="mt-6 border-t border-gray-200 pt-6 dark:border-[#45413c]">
            <TestAccountButton onLoggedIn={continueAfterLogin} />
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              Test account: <strong>{TEST_USER.username}</strong> / password{" "}
              <strong>{TEST_USER.password}</strong>
            </p>
          </div>

          <p className="mt-6 text-gray-500 dark:text-gray-400">
            Don't have an account?{" "}
            <Link
              to="/create-account"
              state={location.state}
              className="text-gray-900 underline underline-offset-4 hover:text-gray-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:text-gray-100 dark:hover:text-gray-300 dark:focus-visible:outline-accent-dark"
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
    </section>
  );
}

export default Login;
