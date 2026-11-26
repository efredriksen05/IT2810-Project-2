import type { MouseEvent } from "react";

type SkipLinkProps = {
  targetId: string;
  label: string;
  onSkip: () => void;
};

// Hidden link that appears on keyboard focus and skips past repeated content
export default function SkipLink({ targetId, label, onSkip }: SkipLinkProps) {
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    onSkip();
  }

  return (
    <a
      href={`#${targetId}`}
      onClick={handleClick}
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:border focus:border-[#dedbd8] focus:bg-white focus:px-4 focus:py-3 focus:text-sm focus:text-[#292624] focus:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus:border-[#504b46] dark:focus:bg-[#242321] dark:focus:text-[#f3f0ea] dark:focus-visible:outline-[#e6dfd6]"
    >
      {label}
    </a>
  );
}
