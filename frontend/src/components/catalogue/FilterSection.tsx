import { useId, type ReactNode } from "react";

type FilterSectionProps = {
  title: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
};

export default function FilterSection({
  title,
  open,
  onToggle,
  children,
}: FilterSectionProps) {
  const contentId = useId();
  return (
    <section className="border-b border-[#dedbd8] dark:border-[#45413c]">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={contentId}
        className="-mx-2 flex w-[calc(100%+1rem)] cursor-pointer items-center justify-between border-0 bg-transparent py-4 pl-2 pr-3 text-left font-sans text-sm uppercase tracking-[0.16em] text-[#282523] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#80766f] dark:text-[#eee9e2]"
      >
        <span>{title}</span>
        <span
          aria-hidden="true"
          className={`h-2 w-2 -translate-y-0.5 border-b-[1.5px] border-r-[1.5px] border-current transition-transform ${open ? "rotate-225" : "rotate-45"}`}
        />
      </button>
      <div id={contentId}>{open && children}</div>
    </section>
  );
}
