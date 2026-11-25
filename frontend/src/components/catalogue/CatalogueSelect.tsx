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
          `min-h-[38px] rounded-[2px] border bg-white dark:bg-[#242321] ${isFocused ? "border-[#80766f] ring-1 ring-[#80766f] dark:border-[#a99b8d] dark:ring-[#a99b8d]" : "border-[#cccccc] hover:border-[#b3b3b3] dark:border-[#494540] dark:hover:border-[#625c55]"} ${isDisabled ? "opacity-60" : ""}`,
        valueContainer: () => "flex min-w-0 flex-wrap gap-1 px-2 py-0.5",
        input: () => "m-0.5 py-0.5 text-[#333333] dark:text-[#eee9e2]",
        placeholder: () => "mx-0.5 text-[#808080] dark:text-[#aaa198]",
        singleValue: () => "mx-0.5 text-[#333333] dark:text-[#eee9e2]",
        // Match the section arrows so the selects do not look disabled.
        indicatorsContainer: () => "text-[#282523] dark:text-[#eee9e2]",
        dropdownIndicator: () =>
          "p-2 hover:text-[#80766f] dark:hover:text-[#a99b8d]",
        clearIndicator: () =>
          "p-2 hover:text-[#80766f] dark:hover:text-[#a99b8d]",
        indicatorSeparator: () => "my-2 w-px bg-[#cccccc] dark:bg-[#494540]",
        menu: () =>
          "z-10! my-2 rounded-[2px] border border-black/10 bg-white shadow-lg dark:border-white/10 dark:bg-[#242321]",
        menuList: () => "py-1",
        option: ({ isFocused, isSelected }) =>
          `px-3 py-2 active:bg-[#e8e3df] dark:active:bg-[#4a4540] ${isSelected ? "bg-[#80766f] text-white dark:bg-[#a99b8d] dark:text-[#242321]" : isFocused ? "bg-[#f4f1ee] text-[#333333] dark:bg-[#3a3733] dark:text-[#eee9e2]" : "text-[#333333] dark:text-[#eee9e2]"}`,
        multiValue: () =>
          "min-w-0 max-w-full rounded-[2px] bg-[#f2f2f2] dark:bg-[#35332f]",
        // Long values wrap so the full name and count stay readable.
        multiValueLabel: () =>
          "py-[3px] pr-[3px] pl-1.5 text-[85%] whitespace-normal! [overflow-wrap:anywhere] text-[#333333] dark:text-[#eee9e2]",
        multiValueRemove: () =>
          "rounded-[2px] px-1 text-[#514943] hover:bg-red-100 hover:text-red-700 dark:text-[#e6dfd6] dark:hover:bg-red-950 dark:hover:text-red-200",
        loadingIndicator: () => "p-2 text-[#808080] dark:text-[#aaa198]",
        loadingMessage: () =>
          "px-3 py-2 text-center text-[#808080] dark:text-[#aaa198]",
        noOptionsMessage: () =>
          "px-3 py-2 text-center text-[#808080] dark:text-[#aaa198]",
      }}
    />
  );
}
