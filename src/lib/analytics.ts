import { CandidateProfile, ScoreCard } from "@/types/candidate";
import { JobConfig } from "@/types/job";
import { Decision } from "@/types/decision";
import { OverrideStats } from "@/types/analytics";

const SCORE_THRESHOLD = 70;

export function computeOverrideStats(
  jobs: JobConfig[],
  candidates: CandidateProfile[],
  scoreCards: ScoreCard[],
  decisions: Decision[],
): OverrideStats[] {
  const byCandidate: Record<string, Decision[]> = decisions.reduce((acc, dec) => {
    acc[dec.candidateId] = acc[dec.candidateId] ? [...acc[dec.candidateId], dec] : [dec];
    return acc;
  }, {} as Record<string, Decision[]>);

  const scoreMap = scoreCards.reduce<Record<string, ScoreCard>>((acc, s) => {
    acc[s.candidateId] = s;
    return acc;
  }, {});

  const jobMap = jobs.reduce<Record<string, string>>((acc, job) => {
    acc[job.id] = job.title;
    return acc;
  }, {});

  const results: Record<string, OverrideStats> = {};

  candidates.forEach((cand) => {
    const score = scoreMap[cand.id];
    if (!score) return;
    const decisionsForCandidate = byCandidate[cand.id];
    if (!decisionsForCandidate || decisionsForCandidate.length === 0) return;
    const latest = decisionsForCandidate[decisionsForCandidate.length - 1];
    const jobId = latest.jobId || cand.jobId;
    const key = jobId;
    if (!results[key]) {
      results[key] = {
        jobId,
        jobTitle: jobMap[jobId] ?? cand.jobTitle,
        aiReject_humanShortlist: 0,
        aiShortlist_humanReject: 0,
      };
    }
    const aiFavours =
      score.hardFilterStatus === "PASS" || (score.softScore ?? 0) >= SCORE_THRESHOLD;
    const humanFavours = latest.action === "SHORTLIST";
    const humanAgainst = latest.action === "REJECT";
    if (!aiFavours && humanFavours) {
      results[key].aiReject_humanShortlist += 1;
    } else if (aiFavours && humanAgainst) {
      results[key].aiShortlist_humanReject += 1;
    }
  });

  return Object.values(results);
}
