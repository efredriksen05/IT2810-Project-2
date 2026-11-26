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
      className="absolute left-6 top-6 z-10 inline-flex items-center rounded-full border border-[#dedbd8] bg-white/90 p-4 text-sm text-[#514943] transition-colors hover:bg-[#f4f1ee] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#80766f] dark:border-[#504b46] dark:bg-[#242321]/90 dark:text-[#e6dfd6] dark:hover:bg-[#302e2a] dark:focus-visible:outline-[#b6aaa0] focus-visible:ring-4 focus-visible:ring-white dark:focus-visible:ring-[#171615]"
    >
      <ArrowLeft size={18} aria-hidden="true" />
    </Link>
  );
}
