export type DecisionAction = "SHORTLIST" | "REJECT" | "NEEDS_CLARIFICATION";

export type DecisionReasonCode =
  | "EXCELLENT_FIT"
  | "GOOD_FIT"
  | "SKILL_MISMATCH"
  | "TOO_JUNIOR"
  | "TOO_SENIOR"
  | "LOCATION_MISMATCH"
  | "COMP_MISMATCH"
  | "CULTURE_MISMATCH"
  | "OTHER";

export type Decision = {
  id: string;
  candidateId: string;
  jobId: string;
  action: DecisionAction;
  reasonCode: DecisionReasonCode;
  reasonText?: string;
  actor: "HR" | "AI";
  createdAt: string;
  previousScore?: number;
  newScore?: number;
};
