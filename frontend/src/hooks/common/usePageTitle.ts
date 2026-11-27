import { useEffect } from "react";

// Sets the browser tab title, so each page can be told apart
export function usePageTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} | Artex` : "Artex";
  }, [title]);
}
