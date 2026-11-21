import { LucideArrowLeft } from "lucide-react";
import { useState, type SubmitEvent as ReactSubmitEvent } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { getAuthReturnDestination } from "../lib/authReturn";

// Hooks
import { useRegister } from "../hooks/auth/useRegister";

export default function CreateAccount() {
  // Router
  const navigate = useNavigate();
  const location = useLocation();

  // State
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  // Hooks
  const { register, isSubmitting, error } = useRegister();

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
    <section className="flex min-h-dvh bg-white text-[#292624] dark:bg-[#171615] dark:text-[#f3f0ea]">
      <section
        aria-labelledby="create-account-heading"
        className="flex w-full items-center justify-center px-6 pb-10 pt-20 md:w-2/5 md:p-8"
      >
        <div className="w-full max-w-sm">
          <Link
            to="/"
            className="absolute left-6 top-6 z-10 inline-flex items-center rounded-full border border-[#dedbd8] bg-white/90 p-4 text-sm text-[#514943] transition-colors hover:bg-[#f4f1ee] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#80766f] dark:border-[#504b46] dark:bg-[#242321]/90 dark:text-[#e6dfd6] dark:hover:bg-[#302e2a] dark:focus-visible:outline-[#b6aaa0]"
          >
            <LucideArrowLeft size="18" />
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
                className="w-full rounded-lg bg-gray-100 px-4 py-3 text-base text-black transition-[background-color] placeholder:text-gray-400 hover:bg-gray-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-[#e6dfd6] focus:bg-white dark:bg-[#292724] dark:text-white dark:hover:bg-[#35322e] dark:focus:bg-[#292724]"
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
                className="w-full rounded-lg bg-gray-100 px-4 py-3 text-base text-black transition-[background-color] placeholder:text-gray-400 hover:bg-gray-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-[#e6dfd6] focus:bg-white dark:bg-[#292724] dark:text-white dark:hover:bg-[#35322e] dark:focus:bg-[#292724]"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting || !username.trim() || !password}
              className="w-full rounded-lg bg-gray-900 py-3 text-white transition-[background-color,scale] enabled:hover:bg-gray-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:bg-[#e6dfd6] dark:text-[#242321] dark:enabled:hover:bg-[#f3f0ea] dark:focus-visible:outline-[#e6dfd6]"
            >
              {isSubmitting ? "Creating account..." : "Create account"}
            </button>

            {error && (
              <p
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
              className="text-gray-900 underline underline-offset-4 hover:text-gray-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:text-gray-100 dark:hover:text-gray-300 dark:focus-visible:outline-[#e6dfd6]"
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
