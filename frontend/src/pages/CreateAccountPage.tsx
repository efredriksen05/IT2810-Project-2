import { useRef, useState, type SubmitEvent as ReactSubmitEvent } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { getAuthReturnDestination } from "../lib/authReturn";
import BackLink from "../components/BackLink";

// Hooks
import { useRegister } from "../hooks/auth/useRegister";
import { useFocusOnLoad } from "../hooks/common/useFocusOnLoad";
import { usePageTitle } from "../hooks/common/usePageTitle";

export default function CreateAccount() {
  // Router
  const navigate = useNavigate();
  const location = useLocation();

  // State
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  // Hooks
  const { register, isSubmitting, error } = useRegister();
  const headingRef = useRef<HTMLHeadingElement>(null);
  usePageTitle("Create account");
  useFocusOnLoad(headingRef);

  // Handlers
  async function handleRegister(event: ReactSubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    const success = await register(username, password);

    if (success) {
      const destination = getAuthReturnDestination(location.state);

      navigate(destination.pathname, {
        replace: true,
        state: destination.state,
      });
    }
  }

  return (
    <section className="flex min-h-dvh bg-white text-foreground-light dark:bg-canvas-dark dark:text-foreground-dark">
      <section
        aria-labelledby="create-account-heading"
        className="flex w-full items-center justify-center px-6 pb-10 pt-20 md:w-2/5 md:p-8"
      >
        <div className="w-full max-w-sm">
          <BackLink to="/" label="Back to catalogue" />

          <h1
            ref={headingRef}
            id="create-account-heading"
            tabIndex={-1}
            className="mb-8 text-4xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-accent-dark md:text-5xl"
          >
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
                aria-describedby={
                  error ? "username-hint register-error" : "username-hint"
                }
                className="w-full rounded-lg border border-input-border-light bg-gray-100 px-4 py-3 text-base text-black transition-[background-color] placeholder:text-gray-600 dark:placeholder:text-gray-400 hover:bg-gray-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-accent-dark focus:bg-white dark:border-input-border-dark dark:bg-input-dark dark:text-white dark:hover:bg-surface-active-dark dark:focus:bg-input-dark"
              />
              <p
                id="username-hint"
                className="text-xs text-gray-600 dark:text-gray-400"
              >
                3–20 characters
              </p>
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
                aria-describedby={
                  error ? "password-hint register-error" : "password-hint"
                }
                className="w-full rounded-lg border border-input-border-light bg-gray-100 px-4 py-3 text-base text-black transition-[background-color] placeholder:text-gray-600 dark:placeholder:text-gray-400 hover:bg-gray-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-accent-dark focus:bg-white dark:border-input-border-dark dark:bg-input-dark dark:text-white dark:hover:bg-surface-active-dark dark:focus:bg-input-dark"
              />
              <p
                id="password-hint"
                className="text-xs text-gray-600 dark:text-gray-400"
              >
                At least 8 characters
              </p>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || !username.trim() || !password}
              className="w-full rounded-lg bg-gray-900 py-3 text-white transition-[background-color,scale] enabled:hover:bg-gray-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:bg-accent-dark dark:text-foreground-on-accent dark:enabled:hover:bg-foreground-dark dark:focus-visible:outline-accent-dark"
            >
              {isSubmitting ? "Creating account..." : "Create account"}
            </button>

            {error && (
              <p
                id="register-error"
                role="alert"
                className="text-sm text-red-700 dark:text-red-400"
              >
                {error}
              </p>
            )}
          </form>

          <p className="mt-6 text-gray-500 dark:text-gray-400">
            Already have an account?{" "}
            <Link
              to="/login"
              state={location.state}
              className="text-gray-900 underline underline-offset-4 hover:text-gray-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:text-gray-100 dark:hover:text-gray-300 dark:focus-visible:outline-accent-dark"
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
    </section>
  );
}
