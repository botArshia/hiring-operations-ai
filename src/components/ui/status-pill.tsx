type Status = "good" | "borderline" | "fail" | "unknown";

type StatusPillProps = {
  label: string;
  status: Status;
};

const statusStyles: Record<Status, string> = {
  good: "bg-green-50 text-green-700 border-green-200",
  borderline: "bg-amber-50 text-amber-700 border-amber-200",
  fail: "bg-red-50 text-red-700 border-red-200",
  unknown: "bg-slate-50 text-slate-700 border-slate-200",
};

export function StatusPill({ label, status }: StatusPillProps) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-medium ${statusStyles[status]}`}
    >
      <span className="h-2 w-2 rounded-full bg-current opacity-70" />
      {label}
    </span>
  );
}
