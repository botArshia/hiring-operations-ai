import { mockCandidateProfiles, mockScoreCards } from "./mockCandidates";
import { ClarificationCycle } from "@/types/clarification";

const now = Date.now();

export const mockClarificationCycles: ClarificationCycle[] = [
  {
    id: "clar-1",
    candidateId: "cand-2",
    jobId: "be-lead",
    status: "Draft",
    channel: "Email",
    subjectLine: "Quick follow-up on your Lead Backend Engineer application",
    introText:
      "Hi {{name}}, thanks for applying to {{jobTitle}} at {{company}}. We loved your background and have a couple of quick questions.",
    outroText:
      "Thanks for clarifying these. We'll review your responses right away and get back soon. – The Startup team",
    questions: [
      {
        id: "q1",
        text: "We see backend experience, but not your primary languages. Which ones do you use day-to-day?",
        isStandard: false,
      },
      {
        id: "q2",
        text: "This role leads a small platform squad. Can you share any recent leadership or mentorship experience?",
        isStandard: false,
      },
      {
        id: "q3",
        text: "Are you open to overlapping 4 hours with IST for team ceremonies?",
        isStandard: true,
      },
    ],
    reasonSummary: "We’re unsure about exact programming languages and leadership depth.",
    createdAt: new Date(now - 5 * 24 * 60 * 60 * 1000).toISOString(),
    lastUpdatedAt: new Date(now - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "clar-2",
    candidateId: "cand-3",
    jobId: "cs-lead",
    status: "Sent",
    channel: "Email",
    subjectLine: "A few quick questions about your CS experience",
    introText:
      "Hi {{name}}, thanks for your time so far. To firm up the fit for {{jobTitle}} at {{company}}, could you share a bit more?",
    outroText:
      "Appreciate the details. We'll incorporate your answers into the next review. – The Startup team",
    questions: [
      {
        id: "q4",
        text: "Have you managed enterprise onboarding or mostly mid-market accounts?",
        isStandard: true,
      },
      {
        id: "q5",
        text: "Do you have examples of exec-level stakeholder management (e.g., QBRs or steering calls)?",
        isStandard: false,
      },
    ],
    reasonSummary: "Enterprise motion and exec relationship depth are unclear.",
    createdAt: new Date(now - 7 * 24 * 60 * 60 * 1000).toISOString(),
    lastUpdatedAt: new Date(now - 2 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "clar-3",
    candidateId: "cand-1",
    jobId: "pm-senior",
    status: "Responded",
    channel: "FormLink",
    subjectLine: "Thanks for clarifying your experience",
    introText:
      "Hi {{name}}, appreciate you sharing a bit more context so we can finalize your application for {{jobTitle}}.",
    outroText:
      "Thank you! We'll loop back after we refresh the scoring. – The Startup team",
    questions: [
      {
        id: "q6",
        text: "Could you share a recent example where you owned an A/B test from hypothesis to rollout?",
        isStandard: true,
      },
      {
        id: "q7",
        text: "For your B2B work, what metrics did you move and how did you measure success?",
        isStandard: false,
      },
    ],
    reasonSummary: "Need concrete product outcomes to refresh scoring.",
    createdAt: new Date(now - 10 * 24 * 60 * 60 * 1000).toISOString(),
    lastUpdatedAt: new Date(now - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
];

// Simple helpers if needed elsewhere
export const clarificationCandidateMap = Object.fromEntries(
  mockCandidateProfiles.map((candidate) => [candidate.id, candidate]),
);

export const clarificationScoreMap = Object.fromEntries(
  mockScoreCards.map((card) => [card.candidateId, card]),
);
