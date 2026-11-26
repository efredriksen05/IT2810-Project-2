import { ArrowLeft } from "lucide-react";
import { Link, type LinkProps } from "react-router-dom";

type BackLinkProps = {
  to: LinkProps["to"];
  label: string;
  state?: LinkProps["state"];
};

// Round arrow link in the top left corner that leads back to a page. The focus
// ring has a light and a dark edge, so it shows on images too.
export default function BackLink({ to, label, state }: BackLinkProps) {
  return (
    <Link
      to={to}
      state={state}
      aria-label={label}
      className="absolute left-6 top-6 z-10 inline-flex items-center rounded-full border border-border-light bg-white/90 p-4 text-sm text-foreground-secondary-light transition-colors hover:bg-surface-hover-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-light dark:border-border-dark dark:bg-surface-dark/90 dark:text-accent-dark dark:hover:bg-surface-hover-dark dark:focus-visible:outline-foreground-muted-dark focus-visible:ring-4 focus-visible:ring-white dark:focus-visible:ring-canvas-dark"
    >
      <ArrowLeft size={18} aria-hidden="true" />
    </Link>
  );
}
