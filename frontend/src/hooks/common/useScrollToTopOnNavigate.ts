import { useEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

// Starts every new page at the top. Back and forward are left alone, so the
// catalogue can return to where the user was.
export function useScrollToTopOnNavigate() {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    if (navigationType !== "POP") window.scrollTo(0, 0);
  }, [pathname, navigationType]);
}
