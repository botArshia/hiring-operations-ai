import React from "react";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  icon?: React.ReactNode;
};

const baseButton =
  "inline-flex items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed";

export function PrimaryButton({
  children,
  className,
  icon,
  type,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type ?? "button"}
      className={`${baseButton} bg-blue-600 px-5 py-2.5 text-white shadow-sm hover:bg-blue-700 focus-visible:ring-offset-white ${className ?? ""}`}
      {...props}
    >
      {icon}
      {children}
    </button>
  );
}

export function SecondaryButton({
  children,
  className,
  icon,
  type,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type ?? "button"}
      className={`${baseButton} border border-gray-200 bg-white px-4 py-2 text-gray-700 hover:bg-gray-50 ${className ?? ""}`}
      {...props}
    >
      {icon}
      {children}
    </button>
  );
}

export function IconButton({
  children,
  className,
  type,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type ?? "button"}
      className={`${baseButton} h-10 w-10 rounded-full border border-gray-200 bg-white text-slate-700 hover:bg-slate-50 ${className ?? ""}`}
      {...props}
    >
      {children}
    </button>
  );
}
