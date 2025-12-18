export type ClarificationStatus =
  | "Draft"
  | "Scheduled"
  | "Sent"
  | "Responded"
  | "UpdatedScores";

export type ClarificationChannel = "Email" | "FormLink";

export type ClarificationQuestion = {
  id: string;
  text: string;
  isStandard: boolean;
};

export type ClarificationCycle = {
  id: string;
  candidateId: string;
  jobId: string;
  status: ClarificationStatus;
  channel: ClarificationChannel;
  subjectLine: string;
  introText: string;
  outroText: string;
  questions: ClarificationQuestion[];
  reasonSummary: string;
  createdAt: string;
  lastUpdatedAt: string;
};
