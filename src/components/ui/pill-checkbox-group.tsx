"use client";

type PillCheckboxGroupProps = {
  label?: string;
  helperText?: string;
  options: string[];
  values: string[];
  onChange: (next: string[]) => void;
};

export function PillCheckboxGroup({
  label,
  helperText,
  options,
  values,
  onChange,
}: PillCheckboxGroupProps) {
  const toggle = (option: string) => {
    if (values.includes(option)) {
      onChange(values.filter((v) => v !== option));
    } else {
      onChange([...values, option]);
    }
  };

  return (
    <div className="space-y-2">
      {label ? (
        <p className="text-sm font-semibold text-slate-800">{label}</p>
      ) : null}
      {helperText ? (
        <p className="text-xs text-slate-500">{helperText}</p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const active = values.includes(option);
          return (
            <button
              key={option}
              type="button"
              onClick={() => toggle(option)}
              className={`rounded-full border px-3 py-1.5 text-sm font-semibold transition ${
                active
                  ? "border-sky-200 bg-sky-50 text-sky-700 shadow-sm"
                  : "border-[var(--border)] bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {option}
            </button>
          );
        })}
      </div>
    </div>
  );
}
