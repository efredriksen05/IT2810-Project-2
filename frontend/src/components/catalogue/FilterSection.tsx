import { useId, type ReactNode } from "react";
import ActiveFilterMarker from "./ActiveFilterMarker";

type FilterSectionProps = {
  title: string;
  open: boolean;
  onToggle: () => void;
  // What is selected in the section, shown next to the title.
  selectedCount?: number;
  selectedLabel?: string;
  children: ReactNode;
};

export default function FilterSection({
  title,
  open,
  onToggle,
  selectedCount = 0,
  selectedLabel,
  children,
}: FilterSectionProps) {
  const contentId = useId();
  const descriptionId = useId();
  // The button keeps the title as its name; the selection is its description.
  const description =
    selectedCount > 0 ? `${selectedCount} selected` : selectedLabel;

  return (
    <section className="border-b border-border-light dark:border-[#45413c]">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={contentId}
        aria-describedby={description ? descriptionId : undefined}
        className="-mx-2 flex w-[calc(100%+1rem)] cursor-pointer items-center justify-between gap-3 border-0 bg-transparent py-4 pl-2 pr-3 text-left font-sans text-sm uppercase tracking-[0.16em] text-[#282523] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus-light dark:text-foreground-secondary-dark"
      >
        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <span>{title}</span>
          <ActiveFilterMarker count={selectedCount} label={selectedLabel} />
        </span>
        <span
          aria-hidden="true"
          className={`h-2 w-2 shrink-0 -translate-y-0.5 border-b-[1.5px] border-r-[1.5px] border-current transition-transform ${open ? "rotate-225" : "rotate-45"}`}
        />
      </button>
      {description && (
        <span id={descriptionId} className="sr-only">
          {description}
        </span>
      )}
      <div id={contentId}>{open && children}</div>
    </section>
  );
}
