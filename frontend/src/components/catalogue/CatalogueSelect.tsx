import Select, { type GroupBase, type Props } from "react-select";

// Keep react-select's keyboard and screen-reader behavior, with Tailwind styling.
export default function CatalogueSelect<
  Option,
  IsMulti extends boolean = false,
>(props: Props<Option, IsMulti, GroupBase<Option>>) {
  return (
    <Select
      {...props}
      unstyled
      classNames={{
        control: ({ isFocused, isDisabled }) =>
          `min-h-[38px] rounded-[2px] border bg-white dark:bg-surface-dark ${isFocused ? "border-focus-light ring-1 ring-focus-light dark:border-accent-muted-dark dark:ring-accent-muted-dark" : "border-input-border-light hover:border-accent-muted-light dark:border-input-border-dark dark:hover:border-accent-muted-dark"} ${isDisabled ? "opacity-60" : ""}`,
        valueContainer: () => "flex min-w-0 flex-wrap gap-1 px-2 py-0.5",
        input: () =>
          "m-0.5 py-0.5 text-[#333333] dark:text-foreground-secondary-dark",
        placeholder: () => "mx-0.5 text-[#6f6f6f] dark:text-[#aaa198]",
        singleValue: () =>
          "mx-0.5 text-[#333333] dark:text-foreground-secondary-dark",
        // Match the section arrows so the selects do not look disabled.
        indicatorsContainer: () =>
          "text-[#282523] dark:text-foreground-secondary-dark",
        dropdownIndicator: () =>
          "p-2 hover:text-accent-muted-light dark:hover:text-accent-muted-dark",
        clearIndicator: () =>
          "p-2 hover:text-accent-muted-light dark:hover:text-accent-muted-dark",
        indicatorSeparator: () => "my-2 w-px bg-[#cccccc] dark:bg-[#494540]",
        menu: () =>
          "z-10! my-2 rounded-[2px] border border-black/10 bg-white shadow-lg dark:border-white/10 dark:bg-surface-dark",
        menuList: () => "py-1",
        option: ({ isFocused, isSelected }) =>
          `px-3 py-2 active:bg-[#e8e3df] dark:active:bg-[#4a4540] ${isSelected ? "bg-accent-muted-light text-white dark:bg-accent-muted-dark dark:text-foreground-on-accent" : isFocused ? "bg-surface-hover-light text-[#333333] dark:bg-[#3a3733] dark:text-foreground-secondary-dark" : "text-[#333333] dark:text-foreground-secondary-dark"}`,
        multiValue: () =>
          "min-w-0 max-w-full rounded-[2px] bg-[#f2f2f2] dark:bg-[#35332f]",
        // Long values wrap so the full name and count stay readable.
        multiValueLabel: () =>
          "py-[3px] pr-[3px] pl-1.5 text-[85%] whitespace-normal! [overflow-wrap:anywhere] text-[#333333] dark:text-foreground-secondary-dark",
        multiValueRemove: () =>
          "rounded-[2px] px-1 text-foreground-secondary-light hover:bg-red-100 hover:text-red-700 dark:text-accent-dark dark:hover:bg-red-950 dark:hover:text-red-200",
        loadingIndicator: () => "p-2 text-[#6f6f6f] dark:text-[#aaa198]",
        loadingMessage: () =>
          "px-3 py-2 text-center text-[#6f6f6f] dark:text-[#aaa198]",
        noOptionsMessage: () =>
          "px-3 py-2 text-center text-[#6f6f6f] dark:text-[#aaa198]",
      }}
    />
  );
}
