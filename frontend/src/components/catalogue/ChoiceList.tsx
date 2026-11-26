type Choice = { value: string; label: string };

type ChoiceListProps = {
  name: string;
  legend: string;
  type: "checkbox" | "radio";
  choices: Choice[];
  selected: string[];
  onChange: (values: string[]) => void;
};

// Shows a short list of filter options directly instead of in a dropdown.
export default function ChoiceList({
  name,
  legend,
  type,
  choices,
  selected,
  onChange,
}: ChoiceListProps) {
  function handleChange(value: string, checked: boolean) {
    if (type === "radio") onChange([value]);
    else
      onChange(
        checked
          ? [...selected, value]
          : selected.filter((item) => item !== value),
      );
  }

  return (
    <fieldset className="m-0 grid gap-1 border-0 p-0">
      {/* The section title already names the filter, so the legend is only
          read by screen readers. */}
      <legend className="sr-only">{legend}</legend>
      {choices.map(({ value, label }) => (
        <label
          key={value}
          className="flex cursor-pointer items-start gap-2.5 py-1 text-sm text-[#333333] dark:text-foreground-secondary-dark"
        >
          <input
            type={type}
            name={name}
            value={value}
            checked={selected.includes(value)}
            onChange={(event) => handleChange(value, event.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-focus-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-light dark:accent-accent-muted-dark dark:focus-visible:outline-accent-dark"
          />
          {label}
        </label>
      ))}
    </fieldset>
  );
}
