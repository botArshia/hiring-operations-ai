"use client";

import { useState } from "react";
import { DecisionAction, DecisionReasonCode } from "@/types/decision";
import { PrimaryButton, SecondaryButton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const reasonLabels: Record<DecisionReasonCode, string> = {
  EXCELLENT_FIT: "Excellent fit",
  GOOD_FIT: "Good fit",
  SKILL_MISMATCH: "Skills don’t match",
  TOO_JUNIOR: "Too junior for this role",
  TOO_SENIOR: "Too senior for this role",
  LOCATION_MISMATCH: "Location doesn’t work",
  COMP_MISMATCH: "Compensation mismatch",
  CULTURE_MISMATCH: "Not a culture fit",
  OTHER: "Other",
};

const titles: Record<DecisionAction, string> = {
  SHORTLIST: "Why are you shortlisting this candidate?",
  REJECT: "Why are you rejecting this candidate?",
  NEEDS_CLARIFICATION: "Why does this candidate need clarification?",
};

type Props = {
  open: boolean;
  action: DecisionAction;
  onSubmit: (reasonCode: DecisionReasonCode, notes?: string) => void;
  onCancel: () => void;
};

export function DecisionReasonModal({ open, action, onSubmit, onCancel }: Props) {
  const [reason, setReason] = useState<DecisionReasonCode>("GOOD_FIT");
  const [notes, setNotes] = useState("");

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 backdrop-blur-sm px-4">
      <Card className="w-full max-w-md space-y-4 p-5">
        <div className="space-y-1">
          <h3 className="text-lg font-semibold text-gray-900">{titles[action]}</h3>
          <p className="text-xs text-gray-500">This helps us improve our AI and analytics over time.</p>
        </div>
        <div className="space-y-2">
          <label className="text-sm font-semibold text-gray-800">Reason</label>
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value as DecisionReasonCode)}
            className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 shadow-inner focus:border-blue-400 focus:outline-none"
          >
            {Object.entries(reasonLabels).map(([code, label]) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <label className="text-sm font-semibold text-gray-800">Notes (optional)</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 shadow-inner focus:border-blue-400 focus:outline-none"
          />
        </div>
        <div className="flex justify-end gap-2">
          <SecondaryButton onClick={onCancel}>Cancel</SecondaryButton>
          <PrimaryButton onClick={() => onSubmit(reason, notes)}>Confirm</PrimaryButton>
        </div>
      </Card>
    </div>
  );
}
