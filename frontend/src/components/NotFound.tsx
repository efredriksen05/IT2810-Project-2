import { useRef } from "react";
import { Link } from "react-router-dom";
import { useFocusOnLoad } from "../hooks/common/useFocusOnLoad";
import { usePageTitle } from "../hooks/common/usePageTitle";

type NotFoundProps = {
  title: string;
  message: string;
};

// Shown when an address or an artwork does not exist, with a way back
export default function NotFound({ title, message }: NotFoundProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  usePageTitle(title);
  useFocusOnLoad(headingRef);

  return (
    <section className="mx-auto flex min-h-[60dvh] max-w-xl flex-col items-start justify-center gap-4 px-6 py-16">
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="font-serif text-4xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-accent-dark"
      >
        {title}
      </h1>
      <p className="text-gray-600 dark:text-gray-400">{message}</p>
      <Link
        to="/"
        className="rounded-lg bg-gray-900 px-5 py-3 text-white hover:bg-gray-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:bg-accent-dark dark:text-foreground-on-accent dark:hover:bg-foreground-dark dark:focus-visible:outline-accent-dark"
      >
        Go to the catalogue
      </Link>
    </section>
  );
}
