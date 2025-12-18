import {
  GlobalAnalyticsSummary,
  JobFunnelStats,
  OverrideStats,
} from "@/types/analytics";

export const mockGlobalAnalyticsSummary: GlobalAnalyticsSummary = {
  totalApplications: 28430,
  totalShortlisted: 8420,
  totalHired: 142,
  avgShortlistRate: 29.6,
  avgTimeToFirstReviewHours: 6.4,
};

export const mockJobFunnelStats: JobFunnelStats[] = [
  {
    jobId: "be-lead",
    jobTitle: "Lead Backend Engineer",
    applications: 420,
    passedHardFilters: 260,
    reviewedByHR: 210,
    shortlisted: 118,
    sentToClarification: 36,
    hired: 4,
    timeToFirstReviewHours: 4.8,
  },
  {
    jobId: "pm-senior",
    jobTitle: "Senior Product Manager",
    applications: 360,
    passedHardFilters: 220,
    reviewedByHR: 185,
    shortlisted: 92,
    sentToClarification: 24,
    hired: 3,
    timeToFirstReviewHours: 5.6,
  },
  {
    jobId: "cs-lead",
    jobTitle: "Customer Success Lead",
    applications: 190,
    passedHardFilters: 120,
    reviewedByHR: 104,
    shortlisted: 52,
    sentToClarification: 12,
    hired: 2,
    timeToFirstReviewHours: 8.1,
  },
];

export const mockOverrideStats: OverrideStats[] = [
  {
    jobId: "be-lead",
    jobTitle: "Lead Backend Engineer",
    aiReject_humanShortlist: 9,
    aiShortlist_humanReject: 6,
  },
  {
    jobId: "pm-senior",
    jobTitle: "Senior Product Manager",
    aiReject_humanShortlist: 6,
    aiShortlist_humanReject: 4,
  },
  {
    jobId: "cs-lead",
    jobTitle: "Customer Success Lead",
    aiReject_humanShortlist: 3,
    aiShortlist_humanReject: 2,
  },
];
