import { useState } from "react";

// Remembers which themes have been shown, so images for the other theme
// are only loaded after switching to it
export function useShownThemes(isDarkMode: boolean) {
  const [shownThemes, setShownThemes] = useState([isDarkMode]);

  if (!shownThemes.includes(isDarkMode)) {
    setShownThemes([...shownThemes, isDarkMode]);
  }

  return {
    light: shownThemes.includes(false),
    dark: shownThemes.includes(true),
  };
}
