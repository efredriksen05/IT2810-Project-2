import { useLogin } from "../../hooks/auth/useLogin";
import { TEST_USER } from "../../lib/testUser";

type TestAccountButtonProps = {
  onLoggedIn: () => void;
  className?: string;
};

export default function TestAccountButton({
  onLoggedIn,
  className = "",
}: TestAccountButtonProps) {
  const { login, isSubmitting, error } = useLogin();

  async function handleClick() {
    if (await login(TEST_USER.username, TEST_USER.password)) onLoggedIn();
  }

  return (
    <div className={className}>
      <button
        type="button"
        onClick={handleClick}
        disabled={isSubmitting}
        className="w-full rounded-lg border border-gray-900 bg-transparent px-4 py-3 text-gray-900 transition-[background-color,scale] hover:bg-gray-100 active:scale-[0.98] disabled:cursor-wait disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:border-accent-dark dark:text-foreground-dark dark:hover:bg-surface-hover-dark dark:focus-visible:outline-accent-dark"
      >
        {isSubmitting ? "Logging in..." : "Use test account"}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
