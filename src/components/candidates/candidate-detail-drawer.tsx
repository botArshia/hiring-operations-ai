/* eslint-disable react/no-unescaped-entities */
/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { COMPANY_NAME } from "@/config/branding";
import { Card } from "@/components/ui/card";
import { PrimaryButton, SecondaryButton } from "@/components/ui/button";
import { HardStatusPill, SourceTag, getScoreColor } from "@/components/ui/candidate-status";
import {
  CandidateProfile,
  ScoreCard,
} from "@/types/candidate";

type Action = "SHORTLIST" | "REJECT" | "NEEDS_CLARIFICATION";

type CandidateDetailDrawerProps = {
  candidate: CandidateProfile | null;
  scoreCard: ScoreCard | null;
  isOpen: boolean;
  onClose: () => void;
  onAction?: (action: Action) => void;
  onRescore?: (candidateId: string) => void;
  onScoreWithAI?: (candidateId: string, jobId: string) => void;
  isScoring?: boolean;
  scoreLoadingId?: string | null;
  onOpenDecision?: (action: Action) => void;
  lastScoreDelta?: { previous: number; next: number } | null;
  wasClarified?: boolean;
};

export function CandidateDetailDrawer({
  candidate,
  scoreCard,
  isOpen,
  onClose,
  onAction,
  onRescore,
  onScoreWithAI,
  isScoring,
  scoreLoadingId,
  onOpenDecision,
  lastScoreDelta,
  wasClarified,
}: CandidateDetailDrawerProps) {
  const router = useRouter();
  const [toast, setToast] = useState<string | null>(null);
  const [availableJobs, setAvailableJobs] = useState<{id: string; title: string}[]>([]);
  const [isChangingJob, setIsChangingJob] = useState(false);
  const [isJobMenuOpen, setIsJobMenuOpen] = useState(false);
  const [jobSearch, setJobSearch] = useState("");
  const [isUpdatingSource, setIsUpdatingSource] = useState(false);
  const [source, setSource] = useState<string>(candidate?.source ?? "Direct");
  const isRescoring = scoreLoadingId === candidate?.id;
  const jobMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 2000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  useEffect(() => {
    if (isOpen) {
      fetch("/api/jobs")
        .then((res) => res.json())
        .then((allJobs) => {
          // Filter to only show open jobs
          const openJobs = allJobs.filter((j: any) => j.status === "open");
          setAvailableJobs(openJobs.map((j: any) => ({ id: j.id, title: j.title })));
        })
        .catch((e) => console.error("Failed to load jobs", e));
    }
  }, [isOpen]);

  useEffect(() => {
    setIsJobMenuOpen(false);
    setJobSearch("");
  }, [isOpen, candidate?.id]);

  useEffect(() => {
    setSource(candidate?.source ?? "Direct");
  }, [candidate?.source]);

  useEffect(() => {
    if (!isJobMenuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (jobMenuRef.current && !jobMenuRef.current.contains(event.target as Node)) {
        setIsJobMenuOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsJobMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isJobMenuOpen]);

  const softTotal = useMemo(() => {
    if (!scoreCard) return 0;
    const { experienceMatch = 0, skillsMatch = 0, domainFit = 0 } =
      scoreCard.softScoreBreakdown;
    return experienceMatch + skillsMatch + domainFit;
  }, [scoreCard]);

  const filteredJobs = useMemo(() => {
    const term = jobSearch.trim().toLowerCase();
    if (!term) return availableJobs;
    return availableJobs.filter((job) => job.title.toLowerCase().includes(term));
  }, [availableJobs, jobSearch]);

  const explicitSkills = useMemo(
    () => Array.from(new Set(candidate?.explicitSkills ?? [])),
    [candidate?.explicitSkills],
  );
  const inferredSkills = useMemo(
    () => Array.from(new Set(candidate?.inferredSkills ?? [])),
    [candidate?.inferredSkills],
  );

  if (!candidate) return null;
  
  const hasScore = !!scoreCard;

  const handleAction = (action: Action, toastMessage?: string) => {
    console.log(`Candidate action: ${action} for ${candidate.name}`);
    onAction?.(action);
    if (action === "NEEDS_CLARIFICATION") {
      router.push(`/clarification?candidateId=${candidate.id}`);
    }
    if (toastMessage) {
      setToast(toastMessage);
    }
  };

  const handleJobChange = async (newJobId: string) => {
    if (!candidate) return;
    if (newJobId === candidate.jobId) {
      setToast("Already assigned to this job");
      return;
    }
    setIsChangingJob(true);
    try {
      const res = await fetch(`/api/candidates/${candidate.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId: newJobId }),
      });
      if (!res.ok) throw new Error("Failed to update job");
      
      const newJob = availableJobs.find((j) => j.id === newJobId);
      setToast(`✅ Moved to ${newJob?.title || "new job"}. Re-scoring for updated match...`);

      // Auto re-score against the new job
      await onScoreWithAI?.(candidate.id, newJobId);

      // Reload the page to refresh candidate list and job title
      window.location.reload();
    } catch (e) {
      console.error("Failed to change job", e);
      setToast("❌ Failed to change job");
    } finally {
      setIsChangingJob(false);
    }
  };

  const handleSourceChange = async (nextSource: string) => {
    if (!candidate) return;
    setIsUpdatingSource(true);
    try {
      const res = await fetch(`/api/candidates/${candidate.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source: nextSource }),
      });
      if (!res.ok) throw new Error("Failed to update source");
      setSource(nextSource);
      setToast("Updated source");
      await onScoreWithAI?.(candidate.id, candidate.jobId);
      window.location.reload();
    } catch (e) {
      console.error("Failed to update source", e);
      setToast("❌ Failed to update source");
    } finally {
      setIsUpdatingSource(false);
    }
  };

  return (
    <div
      className={`fixed inset-y-0 right-0 z-50 w-full max-w-xl transform bg-white shadow-2xl transition duration-200 ${
        isOpen ? "translate-x-0" : "translate-x-full"
      }`}
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-gray-200/70 px-6 py-4">
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <p className="text-xs uppercase tracking-[0.12em] text-slate-500">
                {candidate.jobTitle} · {COMPANY_NAME}
              </p>
              {availableJobs.length > 0 && (
                <div className="relative" ref={jobMenuRef}>
                  <button
                    onClick={() => setIsJobMenuOpen((open) => !open)}
                    disabled={isChangingJob}
                    className="text-xs text-blue-600 hover:text-blue-700 underline decoration-dotted disabled:opacity-50"
                  >
                    {isChangingJob ? "moving..." : "change job"}
                  </button>
                  {isJobMenuOpen ? (
                    <div className="absolute right-0 z-40 mt-2 w-80 rounded-xl border border-slate-200 bg-white shadow-xl">
                      <div className="border-b border-slate-100 px-4 py-3">
                        <p className="text-[11px] uppercase tracking-[0.12em] text-slate-500">
                          Move to a different job
                        </p>
                        <p className="mt-1 text-xs text-slate-600">
                          Current: {candidate.jobTitle}
                        </p>
                        <div className="mt-3 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2 focus-within:border-sky-200 focus-within:ring-1 focus-within:ring-sky-100">
                          <svg className="h-4 w-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <circle cx="11" cy="11" r="7" />
                            <path strokeLinecap="round" d="M21 21l-4.35-4.35" />
                          </svg>
                          <input
                            value={jobSearch}
                            onChange={(e) => setJobSearch(e.target.value)}
                            placeholder="Search jobs"
                            className="w-full bg-transparent py-2 text-sm text-slate-800 outline-none"
                          />
                        </div>
                      </div>
                      <div className="max-h-64 overflow-y-auto p-2">
                        {filteredJobs.length > 0 ? (
                          filteredJobs.map((job) => (
                            <button
                              key={job.id}
                              onClick={() => {
                                setIsJobMenuOpen(false);
                                handleJobChange(job.id);
                              }}
                              disabled={isChangingJob}
                              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition hover:bg-slate-50 ${job.id === candidate.jobId ? "border border-slate-200 bg-slate-50" : ""} disabled:opacity-50`}
                            >
                              <span className="font-semibold text-slate-900">{job.title}</span>
                              {job.id === candidate.jobId ? (
                                <span className="text-[11px] font-semibold uppercase tracking-wide text-emerald-600">
                                  current
                                </span>
                              ) : null}
                            </button>
                          ))
                        ) : (
                          <p className="px-3 py-4 text-sm text-slate-500">No jobs match "{jobSearch}".</p>
                        )}
                      </div>
                    </div>
                  ) : null}
                </div>
              )}
            </div>
            <h2 className="text-2xl font-bold text-slate-900">{candidate.name}</h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {hasScore ? (
                <>
                  <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-semibold ${getScoreColor(scoreCard!.softScore)}`}>
                    {isRescoring || isScoring ? "AI score · updating…" : `AI score · ${scoreCard!.softScore}`}
                  </span>
                  <HardStatusPill status={scoreCard!.hardFilterStatus} />
                </>
              ) : (
                <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-600">
                  {isScoring ? "Scoring..." : "Not scored yet"}
                </span>
              )}
              <SourceTag source={candidate.source} />
              <div className="flex items-center gap-2">
                <label className="text-[11px] uppercase tracking-[0.12em] text-slate-500">Source</label>
                <select
                  value={source}
                  onChange={(e) => handleSourceChange(e.target.value)}
                  disabled={isUpdatingSource}
                  className="rounded-full border border-gray-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700 shadow-sm"
                >
                  <option value="Referral">Referral</option>
                  <option value="Direct">Direct</option>
                  <option value="JobBoard">Job Board</option>
                  <option value="Internal">Internal</option>
                </select>
              </div>
              {wasClarified ? (
                <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                  Updated after Q&A
                </span>
              ) : null}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {candidate.linkedInUrl ? (
              <a
                href={candidate.linkedInUrl}
                target="_blank"
                rel="noreferrer"
                className="rounded-full border border-[var(--border)] px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                View LinkedIn
              </a>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-gray-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Close
            </button>
          </div>
        </div>

        {toast ? (
          <div className="mx-6 mt-3 rounded-xl border border-green-100 bg-green-50 px-4 py-2 text-sm text-green-700 shadow-sm">
            {toast}
          </div>
        ) : null}

        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-4">
          {!hasScore ? (
            <Card className="space-y-4 border-2 border-dashed border-violet-200 bg-violet-50/50">
              <div className="text-center space-y-3 py-4">
                <div className="mx-auto w-12 h-12 rounded-full bg-violet-100 flex items-center justify-center">
                  <svg className="w-6 h-6 text-violet-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">Not scored yet</h3>
                  <p className="text-sm text-slate-600 mt-1">
                    Use AI to evaluate this candidate against the job criteria
                  </p>
                </div>
                <button
                  onClick={() => onScoreWithAI?.(candidate.id, candidate.jobId)}
                  disabled={isScoring}
                  className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-500 to-purple-600 px-6 py-3 text-sm font-semibold text-white shadow-md transition hover:from-violet-600 hover:to-purple-700 disabled:opacity-50"
                >
                  {isScoring ? (
                    <>
                      <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      Scoring with AI...
                    </>
                  ) : (
                    <>
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
                      </svg>
                      Score with AI
                    </>
                  )}
                </button>
              </div>
            </Card>
          ) : (
            <>
              <Card className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-slate-900">Fit summary ✨</h3>
                  <span className="text-xs text-slate-500">AI-generated from CV vs role</span>
                </div>
                {isRescoring ? (
                  <SkeletonLines />
                ) : (
                  <ul className="space-y-2 text-sm text-slate-700">
                    {scoreCard!.explanationBullets.map((bullet) => (
                      <li key={bullet} className="flex items-start gap-2">
                        <span className="mt-1 h-1.5 w-1.5 rounded-full bg-slate-400" />
                        {bullet}
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              <Card className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-slate-900">Hard filters 🔒</h3>
                  <HardStatusPill status={scoreCard!.hardFilterStatus} />
                </div>
                {scoreCard!.hardFilterStatus === "PASS" ? (
                  <p className="flex items-center gap-2 text-sm font-semibold text-green-700">
                    <span className="h-2 w-2 rounded-full bg-green-500" />
                    All hard filters passed.
                  </p>
                ) : (
                  <ul className="space-y-2 text-sm text-slate-700">
                    {scoreCard!.hardFilterReasons.map((reason) => (
                      <li key={reason} className="flex items-start gap-2">
                        <span
                          className={`mt-1 h-2 w-2 rounded-full ${
                            scoreCard!.hardFilterStatus === "FAIL" ? "bg-red-500" : "bg-amber-500"
                          }`}
                        />
                        {reason}
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              <Card className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-slate-900">Score breakdown</h3>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getScoreColor(scoreCard!.softScore)}`}>
                    {isRescoring ? "Updating…" : `Total ${scoreCard!.softScore}`}
                  </span>
                </div>
                {lastScoreDelta ? (
                  <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs font-semibold text-gray-700">
                    Updated after clarification:{" "}
                    <span className="text-gray-500">{lastScoreDelta.previous}</span>
                    <span>→</span>
                    <span className="text-green-700">{lastScoreDelta.next}</span> 🎯
                  </div>
                ) : null}
                <div className="space-y-3">
                  {renderBreakdown("Experience match", scoreCard!.softScoreBreakdown.experienceMatch, isRescoring)}
                  {renderBreakdown("Skills match", scoreCard!.softScoreBreakdown.skillsMatch, isRescoring)}
                  {renderBreakdown("Domain fit", scoreCard!.softScoreBreakdown.domainFit, isRescoring, "How well the candidate's industry/domain background matches the preferred domains for this role")}
                </div>
                <p className="text-xs text-slate-500">Total weighted soft score: {softTotal} / 100.</p>
              </Card>
            </>
          )}

          <Card className="space-y-3">
            <h3 className="text-base font-semibold text-slate-900">Skills 💡</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-slate-800">From CV (Explicit)</p>
                  <span className="group relative">
                    <svg className="h-4 w-4 text-slate-400 cursor-help" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="10" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 16v-4m0-4h.01" />
                    </svg>
                    <span className="invisible group-hover:visible absolute left-6 top-0 z-10 w-64 rounded-lg border border-slate-200 bg-white p-3 text-xs font-normal text-slate-700 shadow-lg">
                      Skills explicitly mentioned in the candidate's CV/resume (e.g., listed in a "Skills" section or directly stated in their experience).
                    </span>
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {explicitSkills.length > 0 ? (
                    explicitSkills.map((skill) => (
                      <span
                        key={`explicit-${skill}`}
                        className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-800"
                      >
                        {skill}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-500">No explicit skills found in CV</span>
                  )}
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-slate-800">Inferred Skills</p>
                  <span className="group relative">
                    <svg className="h-4 w-4 text-slate-400 cursor-help" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="10" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 16v-4m0-4h.01" />
                    </svg>
                    <span className="invisible group-hover:visible absolute left-6 top-0 z-10 w-64 rounded-lg border border-slate-200 bg-white p-3 text-xs font-normal text-slate-700 shadow-lg">
                      Skills AI inferred from job titles, company names, and responsibilities (e.g., a "Backend Engineer at a SaaS company" likely knows APIs, databases, etc.). Always verify during interviews.
                    </span>
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {inferredSkills.length > 0 ? (
                    inferredSkills.map((skill) => (
                      <span
                        key={`inferred-${skill}`}
                        className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700"
                      >
                        {skill}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-500">No skills could be inferred</span>
                  )}
                </div>
                <p className="text-xs text-slate-500">
                  These are inferred from titles and responsibilities; confirm during screening.
                </p>
              </div>
            </div>
          </Card>

          <Card className="space-y-2">
            <h3 className="text-base font-semibold text-slate-900">Experience snapshot</h3>
            <div className="grid gap-3 sm:grid-cols-3">
              <InfoBlock label="Years exp" value={`${candidate.yearsOfExperience ?? "—"}`} />
              <InfoBlock
                label="Current role"
                value={`${candidate.currentTitle ?? "—"}${candidate.currentCompany ? ` @ ${candidate.currentCompany}` : ""}`}
              />
              <InfoBlock label="Location" value={candidate.location ?? "—"} />
            </div>
          </Card>

          {scoreCard?.needsClarification ? (
            <Card className="border border-amber-200 bg-amber-50 space-y-2">
              <h3 className="text-base font-semibold text-amber-800">Needs clarification</h3>
              <p className="text-sm text-amber-800">
                {scoreCard.clarificationReason ??
                  "We're missing some critical information to fully evaluate this profile."}
              </p>
              <SecondaryButton
                className="border-amber-200 text-amber-800 hover:bg-amber-100"
                onClick={() => handleAction("NEEDS_CLARIFICATION", "Added to Clarification Q&A")}
              >
                Add to Clarification Q&A
              </SecondaryButton>
            </Card>
          ) : null}
        </div>

        <div className="sticky bottom-0 border-t border-[var(--border)] bg-white px-6 py-3">
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              className="rounded-lg px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
              onClick={() => onOpenDecision?.("REJECT")}
            >
              Reject
            </button>
            <SecondaryButton
              onClick={() => onOpenDecision?.("NEEDS_CLARIFICATION")}
            >
              Needs clarification
            </SecondaryButton>
            <PrimaryButton
              disabled={isRescoring}
              className={isRescoring ? "opacity-80" : ""}
              onClick={() => onOpenDecision?.("SHORTLIST")}
            >
              Shortlist
            </PrimaryButton>
            <SecondaryButton
              className="ml-auto"
              onClick={() => candidate && onRescore?.(candidate.id)}
              disabled={isRescoring}
            >
              {isRescoring ? "Re-scoring..." : "Re-score candidate"}
            </SecondaryButton>
          </div>
        </div>
      </div>
    </div>
  );
}

function renderBreakdown(label: string, value = 0, loading = false, tooltip?: string) {
  if (loading) {
    return (
      <div className="space-y-1">
        <div className="h-3 w-24 rounded bg-slate-100" />
        <div className="h-2 rounded-full bg-slate-100" />
      </div>
    );
  }
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-sm text-slate-800">
        <span className="flex items-center gap-2">
          {label}
          {tooltip && (
            <span className="group relative">
              <svg className="h-4 w-4 text-slate-400 cursor-help" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 16v-4m0-4h.01" />
              </svg>
              <span className="invisible group-hover:visible absolute left-6 top-0 z-10 w-64 rounded-lg border border-slate-200 bg-white p-3 text-xs font-normal text-slate-700 shadow-lg">
                {tooltip}
              </span>
            </span>
          )}
        </span>
        <span className="text-xs font-semibold text-slate-600">{value}</span>
      </div>
      <div className="h-2 rounded-full bg-slate-100">
        <div
          className="h-2 rounded-full bg-sky-400 transition-all"
          style={{ width: `${Math.min(100, value)}%` }}
        />
      </div>
    </div>
  );
}

function InfoBlock({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-slate-50 px-3 py-2">
      <p className="text-[11px] uppercase tracking-[0.12em] text-slate-500">{label}</p>
      <p className="text-sm font-semibold text-slate-900">{value}</p>
    </div>
  );
}

function SkeletonLines() {
  return (
    <div className="space-y-2">
      <div className="h-3 w-3/4 rounded bg-slate-100 animate-pulse" />
      <div className="h-3 w-2/3 rounded bg-slate-100 animate-pulse" />
      <div className="h-3 w-5/6 rounded bg-slate-100 animate-pulse" />
    </div>
  );
}
