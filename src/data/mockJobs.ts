import { JobConfig } from "@/types/job";

const initialJobs: JobConfig[] = [
  {
    id: "pm-senior",
    title: "Senior Product Manager",
    department: "Product",
    location: "Bangalore",
    employmentType: "Full-time",
    workMode: "Hybrid",
    salaryRange: { min: 45, max: 60, currency: "LPA" },
    numOpenings: 2,
    status: "open",
    jdText:
      "Lead discovery and delivery for our candidate experience pod. Partner closely with design and data.",
    hardCriteria: {
      minYearsExperience: 6,
      requiredSkills: ["Product discovery", "User research", "A/B testing"],
      requiredLocations: ["Bangalore", "Remote"],
      requiredDomains: ["SaaS"],
      mustHaveKeywords: ["B2B", "roadmaps"],
    },
    softCriteria: {
      preferredDomains: ["Fintech", "SaaS"],
      preferredCompanyStages: ["Series A/B", "Late stage"],
      educationPreference: "No preference",
    },
    niceToHave: {
      bonusSkills: ["SQL", "Journey mapping"],
      bonusExperiences: ["Worked with US clients"],
    },
    sourceWeights: { referral: 1.8, direct: 1.2, jobBoard: 0.9 },
    targetShortlistSize: 15,
  },
  {
    id: "be-lead",
    title: "Lead Backend Engineer",
    department: "Engineering",
    location: "Remote - India",
    employmentType: "Full-time",
    workMode: "Remote",
    salaryRange: { min: 60, max: 75, currency: "LPA" },
    numOpenings: 1,
    status: "open",
    jdText:
      "Own services that power our AI triage workflows. Lead design reviews and mentoring.",
    hardCriteria: {
      minYearsExperience: 7,
      requiredSkills: ["Node.js", "PostgreSQL", "System design"],
      requiredLocations: ["Remote"],
      requiredDomains: ["SaaS", "Platform"],
      mustHaveKeywords: ["scalability"],
    },
    softCriteria: {
      preferredDomains: ["SaaS"],
      preferredCompanyStages: ["Late stage", "Enterprise"],
      educationPreference: "Tier 1 & 2",
    },
    niceToHave: {
      bonusSkills: ["AWS", "Kubernetes"],
      bonusExperiences: ["Led a small team", "Early-stage startup"],
    },
    sourceWeights: { referral: 2, direct: 1.3, jobBoard: 0.8 },
    targetShortlistSize: 10,
  },
  {
    id: "cs-lead",
    title: "Customer Success Lead",
    department: "Success",
    location: "Mumbai",
    employmentType: "Full-time",
    workMode: "On-site",
    salaryRange: { min: 25, max: 32, currency: "LPA" },
    numOpenings: 1,
    status: "draft",
    jdText:
      "Build playbooks for enterprise onboarding and ensure adoption of new AI workflows.",
    hardCriteria: {
      minYearsExperience: 5,
      requiredSkills: ["Customer success", "Stakeholder management"],
      requiredLocations: ["Mumbai"],
      requiredDomains: ["Enterprise"],
      mustHaveKeywords: [],
    },
    softCriteria: {
      preferredDomains: ["Enterprise"],
      preferredCompanyStages: ["Series A/B", "Late stage"],
      educationPreference: "No preference",
    },
    niceToHave: {
      bonusSkills: ["Process design"],
      bonusExperiences: ["Worked with US clients"],
    },
    sourceWeights: { referral: 1.5, direct: 1, jobBoard: 0.9 },
    targetShortlistSize: 12,
  },
];

let jobStore = [...initialJobs];

export function getMockJobs(): JobConfig[] {
  return jobStore;
}

export function findMockJob(jobId: string): JobConfig | undefined {
  return jobStore.find((job) => job.id === jobId);
}

export function addMockJob(job: JobConfig) {
  jobStore = [job, ...jobStore];
}

export function updateMockJob(jobId: string, updated: JobConfig) {
  jobStore = jobStore.map((job) => (job.id === jobId ? updated : job));
}

export function resetMockJobs() {
  jobStore = [...initialJobs];
}
