import { Moon, Sun } from "lucide-react";
import { useThemeStore } from "../../store/themeStore";

type ThemeToggleButtonProps = {
  className: string;
  showLabel?: boolean;
};

export default function ThemeToggleButton({
  className,
  showLabel = false,
}: ThemeToggleButtonProps) {
  const isDarkMode = useThemeStore((state) => state.isDarkMode);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);
  const label = isDarkMode ? "Switch to light theme" : "Switch to dark theme";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      aria-pressed={isDarkMode}
      title={label}
      className={className}
    >
      {isDarkMode ? (
        <Sun size={22} strokeWidth={1.5} aria-hidden="true" />
      ) : (
        <Moon size={22} strokeWidth={1.5} aria-hidden="true" />
      )}
      {showLabel && <span>{isDarkMode ? "Light theme" : "Dark theme"}</span>}
    </button>
  );
}
