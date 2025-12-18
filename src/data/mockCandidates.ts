import { CandidateProfile, CandidateStatus, ScoreCard } from "@/types/candidate";

type CandidateRecord = CandidateProfile & { status: CandidateStatus };

export const mockCandidateProfiles: CandidateProfile[] = [
  {
    id: "cand-1",
    name: "Priya Kapoor",
    email: "priya.kapoor@example.com",
    currentTitle: "Product Designer",
    currentCompany: "BrightLabs",
    yearsOfExperience: 6,
    location: "Bangalore",
    linkedInUrl: "https://www.linkedin.com/in/priya-design",
    source: "Referral",
    jobId: "pm-senior",
    jobTitle: "Senior Product Manager",
    explicitSkills: ["Figma", "User research", "Design systems", "B2B SaaS"],
    inferredSkills: ["Workshop facilitation", "Rapid prototyping"],
    lastUpdatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "cand-2",
    name: "Miguel Santos",
    email: "miguel.santos@example.com",
    currentTitle: "Backend Engineer",
    currentCompany: "CloudScale",
    yearsOfExperience: 4.3,
    location: "Remote - Brazil",
    linkedInUrl: "https://www.linkedin.com/in/miguel-backend",
    source: "JobBoard",
    jobId: "be-lead",
    jobTitle: "Lead Backend Engineer",
    explicitSkills: ["Node.js", "PostgreSQL", "Redis"],
    inferredSkills: ["System design", "Observability"],
    lastUpdatedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "cand-3",
    name: "Hannah Lee",
    email: "hannah.lee@example.com",
    currentTitle: "Customer Success Manager",
    currentCompany: "Northwind",
    yearsOfExperience: 5.5,
    location: "Mumbai",
    source: "Direct",
    jobId: "cs-lead",
    jobTitle: "Customer Success Lead",
    explicitSkills: ["Customer success", "Playbooks", "Stakeholder mgmt"],
    inferredSkills: ["Onboarding", "Process design"],
    lastUpdatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
];

export const mockScoreCards: ScoreCard[] = [
  {
    candidateId: "cand-1",
    jobId: "pm-senior",
    hardFilterStatus: "PASS",
    hardFilterReasons: [],
    softScore: 88,
    softScoreBreakdown: {
      experienceMatch: 32,
      skillsMatch: 34,
      domainFit: 12,
      sourceImpact: 10,
    },
    explanationBullets: [
      "6+ years in product design with strong B2B SaaS exposure.",
      "Leads user research and owns design system rollouts.",
      "Referral from hiring manager; likely good culture fit.",
    ],
    needsClarification: false,
  },
  {
    candidateId: "cand-2",
    jobId: "be-lead",
    hardFilterStatus: "BORDERLINE",
    hardFilterReasons: ["Min 7 YoE; candidate has 4.3", "No leadership experience listed"],
    softScore: 72,
    softScoreBreakdown: {
      experienceMatch: 24,
      skillsMatch: 28,
      domainFit: 8,
      sourceImpact: 12,
    },
    explanationBullets: [
      "Strong with Node.js/Postgres; handles scale, but leadership is light.",
      "Remote overlap is fine; might need mentorship to step into lead role.",
      "Job board applicant; credibility boosted slightly by open-source work.",
    ],
    needsClarification: true,
    clarificationReason:
      "Confirm leadership scope and recent system design ownership before moving forward.",
  },
  {
    candidateId: "cand-3",
    jobId: "cs-lead",
    hardFilterStatus: "FAIL",
    hardFilterReasons: [
      "Role requires on-site enterprise experience; candidate is mid-market",
      "Prefers Mumbai but travel flexibility unknown",
    ],
    softScore: 64,
    softScoreBreakdown: {
      experienceMatch: 20,
      skillsMatch: 26,
      domainFit: 10,
      sourceImpact: 8,
    },
    explanationBullets: [
      "Good playbook and stakeholder skills; success metrics not listed.",
      "Experience mostly mid-market; enterprise motion unclear.",
      "Direct applicant; needs deeper validation on exec relationships.",
    ],
    needsClarification: false,
  },
];

export const mockCandidateRecords: CandidateRecord[] = mockCandidateProfiles.map((candidate, idx) => {
  const defaultStatuses: CandidateStatus[] = ["New", "To Review", "Shortlisted"];
  return { ...candidate, status: defaultStatuses[idx] ?? "New" };
});
