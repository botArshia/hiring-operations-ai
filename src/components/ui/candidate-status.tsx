import { CandidateSource, HardFilterStatus } from "@/types/candidate";

export function getScoreColor(score: number) {
  if (score >= 80) return "bg-green-50 text-green-700 border-green-200";
  if (score >= 60) return "bg-blue-50 text-blue-700 border-blue-200";
  if (score >= 40) return "bg-amber-50 text-amber-700 border-amber-200";
  return "bg-red-50 text-red-700 border-red-200";
}

export function HardStatusPill({ status }: { status: HardFilterStatus }) {
  const map: Record<HardFilterStatus, { label: string; className: string }> = {
    PASS: { label: "Pass", className: "bg-green-50 text-green-700 border-green-200" },
    BORDERLINE: { label: "Borderline", className: "bg-amber-50 text-amber-700 border-amber-200" },
    FAIL: { label: "Fail", className: "bg-red-50 text-red-700 border-red-200" },
  };
  const item = map[status];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium ${item.className}`}>
      {item.label}
    </span>
  );
}

export function SourceTag({ source }: { source: CandidateSource }) {
  const map: Record<CandidateSource, { label: string; className: string }> = {
    Referral: { label: "Referral", className: "bg-purple-50 text-purple-700 border-purple-200" },
    Direct: { label: "Direct", className: "bg-blue-50 text-blue-700 border-blue-200" },
    JobBoard: { label: "Job board", className: "bg-slate-50 text-slate-700 border-slate-200" },
    Internal: { label: "Internal", className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  };
  const item = map[source];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium ${item.className}`}>
      {item.label}
    </span>
  );
}
