export type JobFunnelStats = {
  jobId: string;
  jobTitle: string;
  applications: number;
  passedHardFilters: number;
  reviewedByHR: number;
  shortlisted: number;
  sentToClarification: number;
  hired: number;
  timeToFirstReviewHours: number;
};

export type OverrideStats = {
  jobId: string;
  jobTitle: string;
  aiReject_humanShortlist: number;
  aiShortlist_humanReject: number;
};

export type GlobalAnalyticsSummary = {
  totalApplications: number;
  totalShortlisted: number;
  totalHired: number;
  avgShortlistRate: number;
  avgTimeToFirstReviewHours: number;
};
