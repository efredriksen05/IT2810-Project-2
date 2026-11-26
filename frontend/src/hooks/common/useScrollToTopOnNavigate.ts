import { useEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

// Starts every new page at the top. Changes that stay on the same page, such
// as filters or the open filter panel, keep the scroll position, and back and
// forward are left alone so the catalogue can return to where the user was.
export function useScrollToTopOnNavigate() {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  const previousPathname = useRef(pathname);

  useEffect(() => {
    if (pathname === previousPathname.current) return;
    previousPathname.current = pathname;

    if (navigationType !== "POP") window.scrollTo(0, 0);
  }, [pathname, navigationType]);
}
