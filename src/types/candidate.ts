export type HardFilterStatus = "PASS" | "FAIL" | "BORDERLINE";

export type CandidateSource = "Referral" | "Direct" | "JobBoard" | "Internal";

export type CandidateStatus =
  | "New"
  | "To Review"
  | "Shortlisted"
  | "Rejected"
  | "Needs Clarification";

export type CandidateProfile = {
  id: string;
  name: string;
  email?: string;
  currentTitle?: string;
  currentCompany?: string;
  yearsOfExperience?: number;
  location?: string;
  linkedInUrl?: string;
  portfolioUrl?: string;
  source: CandidateSource;
  jobId: string;
  jobTitle: string;
  explicitSkills: string[];
  inferredSkills: string[];
  lastUpdatedAt: string;
};

export type ScoreCard = {
  candidateId: string;
  jobId: string;
  hardFilterStatus: HardFilterStatus;
  hardFilterReasons: string[];
  softScore: number;
  softScoreBreakdown: {
    experienceMatch?: number;
    skillsMatch?: number;
    domainFit?: number;
    sourceImpact?: number;
  };
  explanationBullets: string[];
  needsClarification: boolean;
  clarificationReason?: string;
};
