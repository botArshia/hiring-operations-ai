export type JobStatus = "open" | "closed" | "draft";

export type JobConfig = {
  id: string;
  title: string;
  department: string;
  location: string;
  employmentType: "Full-time" | "Part-time" | "Contract" | "Internship";
  workMode: "On-site" | "Hybrid" | "Remote";
  salaryRange?: { min?: number; max?: number; currency: string };
  numOpenings?: number;
  status: JobStatus;
  jdText?: string | null;
  jdLink?: string | null;
  hardCriteria: {
    minYearsExperience?: number;
    requiredSkills: string[];
    requiredLocations: string[];
    requiredDomains: string[];
    mustHaveKeywords: string[];
  };
  softCriteria: {
    preferredDomains: string[];
    preferredCompanyStages: string[];
    educationPreference?: "No preference" | "Tier 1" | "Tier 1 & 2";
  };
  niceToHave: {
    bonusSkills: string[];
    bonusExperiences: string[];
  };
  sourceWeights: {
    referral: number;
    direct: number;
    jobBoard: number;
  };
  targetShortlistSize?: number;
};
