import { JobConfig } from "@/types/job";
import { CandidateProfile, ScoreCard } from "@/types/candidate";
import { ClarificationCycle } from "@/types/clarification";
import { Decision } from "@/types/decision";
import { getMockJobs } from "@/data/mockJobs";
import { mockCandidateRecords, mockScoreCards } from "@/data/mockCandidates";
import { mockClarificationCycles } from "@/data/mockClarifications";
import { mockDecisions } from "@/data/mockDecisions";

function isBrowser() {
  return typeof window !== "undefined";
}

function load<T>(key: string, fallback: T): T {
  if (!isBrowser()) return fallback;
  const raw = window.localStorage.getItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function save<T>(key: string, value: T) {
  if (!isBrowser()) return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

export function loadJobs(): JobConfig[] {
  return load<JobConfig[]>("hrforhr_jobs", getMockJobs());
}
export function saveJobs(jobs: JobConfig[]) {
  save("hrforhr_jobs", jobs);
}

export function loadCandidates(): CandidateProfile[] {
  return load<CandidateProfile[]>("hrforhr_candidates", mockCandidateRecords);
}
export function saveCandidates(candidates: CandidateProfile[]) {
  save("hrforhr_candidates", candidates);
}

export function loadScoreCards(): ScoreCard[] {
  return load<ScoreCard[]>("hrforhr_scorecards", mockScoreCards);
}
export function saveScoreCards(scoreCards: ScoreCard[]) {
  save("hrforhr_scorecards", scoreCards);
}

export function loadClarifications(): ClarificationCycle[] {
  return load<ClarificationCycle[]>("hrforhr_clarifications", mockClarificationCycles);
}
export function saveClarifications(clarifications: ClarificationCycle[]) {
  save("hrforhr_clarifications", clarifications);
}

export function loadDecisions(): Decision[] {
  return load<Decision[]>("hrforhr_decisions", mockDecisions);
}
export function saveDecisions(decisions: Decision[]) {
  save("hrforhr_decisions", decisions);
}
