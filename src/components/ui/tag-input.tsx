"use client";

import { useState, KeyboardEvent } from "react";
import { CloseIcon } from "./icons";

type TagInputProps = {
  label?: string;
  helperText?: string;
  placeholder?: string;
  values: string[];
  onChange: (next: string[]) => void;
};

export function TagInput({
  label,
  helperText,
  placeholder,
  values,
  onChange,
}: TagInputProps) {
  const [inputValue, setInputValue] = useState("");

  const addValue = (value: string) => {
    const cleaned = value.trim();
    if (!cleaned) return;
    if (values.includes(cleaned)) return;
    onChange([...values, cleaned]);
    setInputValue("");
  };

  const removeValue = (value: string) => {
    onChange(values.filter((v) => v !== value));
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addValue(inputValue);
    } else if (e.key === "Backspace" && !inputValue && values.length) {
      removeValue(values[values.length - 1]);
    }
  };

  return (
    <div className="space-y-2">
      {label ? (
        <label className="text-sm font-semibold text-slate-800">{label}</label>
      ) : null}
      {helperText ? (
        <p className="text-xs text-slate-500">{helperText}</p>
      ) : null}
      <div className="flex flex-wrap gap-2 rounded-xl border border-[var(--border)] bg-white px-3 py-2 shadow-inner shadow-slate-100 focus-within:border-sky-300 focus-within:ring-1 focus-within:ring-sky-200">
        {values.map((value) => (
          <span
            key={value}
            className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-800"
          >
            {value}
            <button
              type="button"
              onClick={() => removeValue(value)}
              className="text-slate-500 transition hover:text-slate-700"
              aria-label={`Remove ${value}`}
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </span>
        ))}
        <input
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder ?? "Type and press enter"}
          className="min-w-[120px] flex-1 bg-transparent px-1 py-2 text-sm text-slate-800 outline-none"
        />
      </div>
    </div>
  );
}
