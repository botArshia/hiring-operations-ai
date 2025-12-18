import React from "react";

type CardProps = {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
};

export function Card({ children, className, onClick }: CardProps) {
  return (
    <div
      className={`rounded-2xl border border-gray-200/70 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.08)] transition-shadow hover:shadow-[0_4px_12px_rgba(15,23,42,0.10)] ${className ?? ""}`}
      onClick={onClick}
    >
      {children}
    </div>
  );
}
