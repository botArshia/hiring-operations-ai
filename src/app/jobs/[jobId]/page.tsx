/* eslint-disable react/no-unescaped-entities */
"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { PrimaryButton, SecondaryButton } from "@/components/ui/button";
import { TagInput } from "@/components/ui/tag-input";
import { LabeledSlider } from "@/components/ui/labeled-slider";
import { PillCheckboxGroup } from "@/components/ui/pill-checkbox-group";
import { JobConfig, JobStatus } from "@/types/job";

const normalizeJob = (job: JobConfig): JobConfig => ({
  ...job,
  hardCriteria: {
    minYearsExperience: job.hardCriteria?.minYearsExperience ?? 0,
    requiredSkills: job.hardCriteria?.requiredSkills ?? [],
    requiredLocations: job.hardCriteria?.requiredLocations ?? [],
    requiredDomains: job.hardCriteria?.requiredDomains ?? [],
    mustHaveKeywords: job.hardCriteria?.mustHaveKeywords ?? [],
  },
  softCriteria: {
    preferredDomains: job.softCriteria?.preferredDomains ?? [],
    preferredCompanyStages: job.softCriteria?.preferredCompanyStages ?? [],
    educationPreference: job.softCriteria?.educationPreference ?? "No preference",
  },
  niceToHave: {
    bonusSkills: job.niceToHave?.bonusSkills ?? [],
    bonusExperiences: job.niceToHave?.bonusExperiences ?? [],
  },
  sourceWeights: {
    referral: job.sourceWeights?.referral ?? 1.3,
    direct: job.sourceWeights?.direct ?? 1.1,
    jobBoard: job.sourceWeights?.jobBoard ?? 1.0,
  },
});

const statusCopy: Record<JobStatus, { label: string; className: string }> = {
  open: { label: "Open ✅", className: "bg-green-50 text-green-700" },
  closed: { label: "Closed", className: "bg-slate-100 text-slate-600" },
  draft: { label: "Draft ✏️", className: "bg-amber-50 text-amber-700" },
};

const locationOptions = ["Bangalore", "Mumbai", "Remote", "Delhi NCR"];
const domainOptions = ["SaaS", "Fintech", "E-commerce", "Healthcare"];
const companyStages = ["Seed", "Series A/B", "Late stage", "Enterprise", "Agency"];

export default function JobDetailsPage() {
  const router = useRouter();
  const params = useParams<{ jobId: string }>();
  const jobId = params?.jobId as string;

  const [job, setJob] = useState<JobConfig | null>(null);
  const [originalJob, setOriginalJob] = useState<JobConfig | null>(null);
  const [activeTab, setActiveTab] = useState<"overview" | "criteria">("overview");
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [isExtractingJD, setIsExtractingJD] = useState(false);

  useEffect(() => {
    const fetchJob = async () => {
      const res = await fetch(`/api/jobs/${jobId}`);
      if (!res.ok) return;
      const data = (await res.json()) as JobConfig;
      const normalized = normalizeJob(data);
      setJob(normalized);
      setOriginalJob(normalized);
    };
    fetchJob().catch((e) => console.error("Failed to load job", e));
  }, [jobId]);

  useEffect(() => {
    if (savedMessage) {
      const timer = setTimeout(() => setSavedMessage(null), 2500);
      return () => clearTimeout(timer);
    }
  }, [savedMessage]);

  const updateJob = (next: Partial<JobConfig>) =>
    setJob((prev) => (prev ? normalizeJob({ ...prev, ...next }) : prev));

  const summaryLines = useMemo(() => {
    if (!job) return [];
    const lines: string[] = [];
    if (job.hardCriteria.minYearsExperience) {
      lines.push(
        `We’ll prioritize candidates with ${job.hardCriteria.minYearsExperience}+ years of experience.`,
      );
    }
    if (job.hardCriteria.requiredSkills.length) {
      lines.push(
        `Strong focus on: ${job.hardCriteria.requiredSkills.slice(0, 3).join(", ")}${
          job.hardCriteria.requiredSkills.length > 3 ? "…" : ""
        }.`,
      );
    }
    if (job.softCriteria.preferredDomains.length) {
      lines.push(
        `Bonus points for ${job.softCriteria.preferredDomains.join(", ")} domain exposure.`,
      );
    }
    lines.push(
      `Referrals count ${job.sourceWeights.referral.toFixed(
        1,
      )}x, direct ${job.sourceWeights.direct.toFixed(
        1,
      )}x, job boards ${job.sourceWeights.jobBoard.toFixed(1)}x.`,
    );
    if (job.targetShortlistSize) {
      lines.push(`We’ll aim for about ${job.targetShortlistSize} candidates in your shortlist.`);
    }
    return lines;
  }, [job]);

  const resetToDefaults = () => {
    if (originalJob) setJob(JSON.parse(JSON.stringify(originalJob)));
  };

  const extractFromJD = async () => {
    if (!job || (!job.jdText && !job.jdLink)) {
      setSavedMessage("No JD text or link to analyze");
      return;
    }
    setIsExtractingJD(true);
    try {
      const res = await fetch("/api/ai/extract-jd", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jdText: job.jdText, jdLink: job.jdLink }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to extract");
      }
      const extracted = await res.json();
      console.log("AI extracted:", extracted);
      
      // Safely merge arrays, handling undefined/null values
      const mergeArrays = (existing: string[] | undefined, incoming: string[] | undefined) => 
        Array.from(new Set([...(existing || []), ...(incoming || [])]));

      const newJob: JobConfig = {
        ...job,
        hardCriteria: {
          minYearsExperience: extracted.hardCriteria?.minYearsExperience || job.hardCriteria?.minYearsExperience || 0,
          requiredSkills: mergeArrays(job.hardCriteria?.requiredSkills, extracted.hardCriteria?.requiredSkills),
          requiredLocations: mergeArrays(job.hardCriteria?.requiredLocations, extracted.hardCriteria?.requiredLocations),
          requiredDomains: mergeArrays(job.hardCriteria?.requiredDomains, extracted.hardCriteria?.requiredDomains),
          mustHaveKeywords: mergeArrays(job.hardCriteria?.mustHaveKeywords, extracted.hardCriteria?.mustHaveKeywords),
        },
        softCriteria: {
          preferredDomains: mergeArrays(job.softCriteria?.preferredDomains, extracted.softCriteria?.preferredDomains),
          preferredCompanyStages: mergeArrays(job.softCriteria?.preferredCompanyStages, extracted.softCriteria?.preferredCompanyStages),
          educationPreference: extracted.softCriteria?.educationPreference || job.softCriteria?.educationPreference || "No preference",
        },
        niceToHave: {
          bonusSkills: mergeArrays(job.niceToHave?.bonusSkills, extracted.niceToHave?.bonusSkills),
          bonusExperiences: mergeArrays(job.niceToHave?.bonusExperiences, extracted.niceToHave?.bonusExperiences),
        },
      };
      
      setJob(newJob);
      setSavedMessage(`✨ AI extracted: ${extracted.hardCriteria?.requiredSkills?.length || 0} skills, ${extracted.hardCriteria?.requiredDomains?.length || 0} domains`);
    } catch (e) {
      console.error("Extract JD failed", e);
      setSavedMessage(e instanceof Error ? e.message : "Failed to extract from JD");
    } finally {
      setIsExtractingJD(false);
    }
  };

  const handleSave = () => {
    if (!job) return;
    fetch(`/api/jobs/${job.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(job),
    })
      .then((res) => res.json())
      .then((updated) => {
        setJob(updated);
        setOriginalJob(updated);
        setSavedMessage("Saved! 🎉");
      })
      .catch((e) => {
        console.error("Save failed", e);
        setSavedMessage("Save failed");
      });
  };

  if (!job) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Job not found"
          subtitle="The job you’re looking for might have been removed."
          actions={<SecondaryButton onClick={() => router.push("/jobs")}>Back</SecondaryButton>}
        />
        <Card className="p-5 text-sm text-slate-600">
          Try returning to the jobs list to pick a different role.
        </Card>
      </div>
    );
  }

  const status = statusCopy[job.status];

  const handleStatusChange = (newStatus: JobStatus) => {
    if (!job) return;
    updateJob({ status: newStatus });
    setSavedMessage(`Job status changed to ${newStatus}`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={job.title}
        subtitle="Define your ideal candidate and how we score applications."
        actions={
          <>
            <SecondaryButton onClick={() => router.push("/jobs")}>
              Back to Jobs
            </SecondaryButton>
            <PrimaryButton onClick={handleSave}>Save job</PrimaryButton>
          </>
        }
      />

      {savedMessage ? (
        <div className="flex items-center gap-2 rounded-xl border border-green-100 bg-green-50 px-4 py-2 text-sm text-green-800 shadow-sm">
          {savedMessage}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-4">
          <div className="flex gap-3 border-b border-gray-200/70">
            {[
              { key: "overview", label: "Overview" },
              { key: "criteria", label: "Criteria & scoring" },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as "overview" | "criteria")}
                className={`px-4 pb-3 text-sm font-semibold transition ${
                  activeTab === tab.key
                    ? "border-b-2 border-blue-600 text-gray-900"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === "overview" ? (
            <div className="space-y-4">
              <Card className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-[0.12em] text-gray-400">
                      Department
                    </p>
                    <p className="text-base font-semibold text-gray-900">
                      {job.department}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium ${status.className}`}
                    >
                      {status.label}
                    </span>
                    <select
                      value={job.status}
                      onChange={(e) => handleStatusChange(e.target.value as JobStatus)}
                      className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-800 shadow-inner shadow-slate-100 focus:border-blue-400 focus:outline-none"
                    >
                      <option value="draft">Draft</option>
                      <option value="open">Open</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <InfoItem label="Location" value={job.location} />
                  <InfoItem label="Work mode" value={job.workMode} />
                  <InfoItem label="Employment type" value={job.employmentType} />
                  <InfoItem label="Openings" value={`${job.numOpenings ?? 1}`} />
                </div>
              </Card>

              <Card className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-semibold text-gray-900">
                      Job description
                    </h3>
                    {job.jdLink && (
                      <a
                        href={job.jdLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
                      >
                        Open link ↗
                      </a>
                    )}
                  </div>
                  <textarea
                    value={job.jdText || ""}
                    onChange={(e) => updateJob({ jdText: e.target.value })}
                    rows={8}
                    placeholder="Paste the full job description here. This is required for AI features to work."
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 shadow-inner focus:border-blue-400 focus:outline-none"
                  />
                  <p className="text-xs text-gray-500">
                    💡 Tip: Copy the JD from the job posting page and paste it here, then click "Auto-fill from JD" in the Criteria tab.
                  </p>
                </Card>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <p className="text-sm text-gray-700">
                  Build your must-haves and nice-to-haves. No code, just sliders and chips.
                </p>
                <div className="flex items-center gap-3">
                  {(job.jdText || job.jdLink) && (
                    <button
                      type="button"
                      onClick={extractFromJD}
                      disabled={isExtractingJD}
                      className="flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-500 to-purple-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:from-violet-600 hover:to-purple-700 disabled:opacity-50"
                    >
                      {isExtractingJD ? (
                        <>
                          <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                          </svg>
                          Analyzing...
                        </>
                      ) : (
                        <>
                          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456z" />
                          </svg>
                          Auto-fill from JD
                        </>
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={resetToDefaults}
                    className="text-xs font-semibold text-gray-500 underline decoration-dotted underline-offset-4 hover:text-gray-700"
                  >
                    Reset to defaults
                  </button>
                </div>
              </div>

              <Card className="space-y-4">
                <SectionHeader
                  title="Must-haves (hard filters) 🔒"
                  subtitle="If a candidate doesn’t match these, they’re unlikely to move forward."
                />
                <LabeledSlider
                  label="Minimum years of experience"
                  helperText="Set a comfortable minimum — you can override manually later."
                  min={0}
                  max={15}
                  value={job.hardCriteria.minYearsExperience ?? 0}
                  onChange={(value) =>
                    updateJob({
                      hardCriteria: { ...job.hardCriteria, minYearsExperience: value },
                    })
                  }
                  suffix="+ yrs"
                />
                <TagInput
                  label="Required skills"
                  helperText="Type a skill and press enter. Add anything from tools to languages."
                  values={job.hardCriteria.requiredSkills}
                  onChange={(values) =>
                    updateJob({ hardCriteria: { ...job.hardCriteria, requiredSkills: values } })
                  }
                  placeholder="e.g. Python, B2B SaaS, Figma"
                />
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="space-y-3">
                    <TagInput
                      label="Required locations"
                      helperText="Pick from quick chips or add your own."
                      values={job.hardCriteria.requiredLocations}
                      onChange={(values) =>
                        updateJob({
                          hardCriteria: { ...job.hardCriteria, requiredLocations: values },
                        })
                      }
                      placeholder="Add location"
                    />
                    <QuickChips
                      options={locationOptions}
                      values={job.hardCriteria.requiredLocations}
                      onAdd={(value) =>
                        updateJob({
                          hardCriteria: {
                            ...job.hardCriteria,
                            requiredLocations: Array.from(
                              new Set([...job.hardCriteria.requiredLocations, value]),
                            ),
                          },
                        })
                      }
                    />
                  </div>
                  <div className="space-y-3">
                    <TagInput
                      label="Required domains"
                      helperText="Industry or product areas candidates must know."
                      values={job.hardCriteria.requiredDomains}
                      onChange={(values) =>
                        updateJob({
                          hardCriteria: { ...job.hardCriteria, requiredDomains: values },
                        })
                      }
                      placeholder="Fintech, SaaS, E-commerce"
                    />
                    <QuickChips
                      options={domainOptions}
                      values={job.hardCriteria.requiredDomains}
                      onAdd={(value) =>
                        updateJob({
                          hardCriteria: {
                            ...job.hardCriteria,
                            requiredDomains: Array.from(
                              new Set([...job.hardCriteria.requiredDomains, value]),
                            ),
                          },
                        })
                      }
                    />
                  </div>
                </div>
                <TagInput
                  label="Must-have keywords"
                  helperText="We’ll look for these in resumes and cover letters."
                  values={job.hardCriteria.mustHaveKeywords}
                  onChange={(values) =>
                    updateJob({
                      hardCriteria: { ...job.hardCriteria, mustHaveKeywords: values },
                    })
                  }
                  placeholder="Compliance, GTM, stakeholder"
                />
              </Card>

              <Card className="space-y-4">
                <SectionHeader
                  title="Nice-to-have preferences ✨"
                  subtitle="These won’t block candidates, but give them a higher score."
                />
                <TagInput
                  label="Preferred domains"
                  values={job.softCriteria.preferredDomains}
                  onChange={(values) =>
                    updateJob({
                      softCriteria: { ...job.softCriteria, preferredDomains: values },
                    })
                  }
                  placeholder="E.g. SaaS, Consumer apps"
                  helperText="Bonus if they’ve seen these spaces before."
                />
                <PillCheckboxGroup
                  label="Preferred company stages"
                  helperText="What size of org should they have navigated?"
                  options={companyStages}
                  values={job.softCriteria.preferredCompanyStages}
                  onChange={(values) =>
                    updateJob({
                      softCriteria: { ...job.softCriteria, preferredCompanyStages: values },
                    })
                  }
                />
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-gray-900">Education preference</p>
                    <span className="group relative">
                      <svg className="h-4 w-4 text-gray-400 cursor-help" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="10" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 16v-4m0-4h.01" />
                      </svg>
                      <span className="invisible group-hover:visible absolute left-6 top-0 z-10 w-72 rounded-lg border border-gray-200 bg-white p-3 text-xs font-normal text-gray-700 shadow-lg">
                        <strong>Tier 1:</strong> Top-ranked universities (e.g., IITs, IIMs, Stanford, MIT)<br /><br />
                        <strong>Tier 1 & 2:</strong> Top and well-regarded universities (e.g., NITs, top state universities, recognized international institutions)<br /><br />
                        <strong>No preference:</strong> Education background won't affect scoring
                      </span>
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {["No preference", "Tier 1", "Tier 1 & 2"].map((option) => (
                      <label
                        key={option}
                        className={`flex cursor-pointer items-center gap-2 rounded-full border px-3 py-2 text-sm font-semibold transition ${
                          job.softCriteria.educationPreference === option
                            ? "border-blue-200 bg-blue-50 text-blue-700"
                            : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                        }`}
                      >
                        <input
                          type="radio"
                          name="educationPreference"
                          className="accent-[var(--accent)]"
                          checked={job.softCriteria.educationPreference === option}
                          onChange={() =>
                            updateJob({
                              softCriteria: {
                                ...job.softCriteria,
                                educationPreference: option as JobConfig["softCriteria"]["educationPreference"],
                              },
                            })
                          }
                        />
                        {option}
                      </label>
                    ))}
                  </div>
                  <p className="text-xs text-gray-500">
                    We'll treat these as soft signals: candidates who match more of these will be
                    ranked higher, but not auto-rejected.
                  </p>
                </div>
              </Card>

              <Card className="space-y-4">
                <SectionHeader
                  title="Bonus points ⭐"
                  subtitle="Extra brownie points for candidates who stand out."
                />
                <TagInput
                  label="Bonus skills"
                  values={job.niceToHave.bonusSkills}
                  onChange={(values) =>
                    updateJob({
                      niceToHave: { ...job.niceToHave, bonusSkills: values },
                    })
                  }
                  placeholder="E.g. Public speaking, Security reviews"
                />
                <TagInput
                  label="Bonus experiences"
                  values={job.niceToHave.bonusExperiences}
                  onChange={(values) =>
                    updateJob({
                      niceToHave: { ...job.niceToHave, bonusExperiences: values },
                    })
                  }
                  placeholder="Early-stage startup, Led a small team, Worked with US clients"
                />
              </Card>

              <Card className="space-y-4">
                <SectionHeader
                  title="Source weighting"
                  subtitle="Tell us how much you trust each source."
                />
                <LabeledSlider
                  label="Referral"
                  helperText="Give extra weight to referrals."
                  min={0.5}
                  max={2}
                  step={0.1}
                  value={job.sourceWeights.referral}
                  onChange={(value) =>
                    updateJob({ sourceWeights: { ...job.sourceWeights, referral: value } })
                  }
                  suffix="x"
                />
                <LabeledSlider
                  label="Direct application"
                  helperText="Company careers page or direct outreach."
                  min={0.5}
                  max={2}
                  step={0.1}
                  value={job.sourceWeights.direct}
                  onChange={(value) =>
                    updateJob({ sourceWeights: { ...job.sourceWeights, direct: value } })
                  }
                  suffix="x"
                />
                <LabeledSlider
                  label="Job board"
                  helperText="Applicants from external boards."
                  min={0.5}
                  max={2}
                  step={0.1}
                  value={job.sourceWeights.jobBoard}
                  onChange={(value) =>
                    updateJob({ sourceWeights: { ...job.sourceWeights, jobBoard: value } })
                  }
                  suffix="x"
                />
              </Card>

              <Card className="space-y-3">
                <SectionHeader
                  title="Shortlist goal"
                  subtitle="Roughly how many candidates do you want to reach interviews?"
                />
                <LabeledSlider
                  label="Target shortlist size"
                  min={5}
                  max={50}
                  value={job.targetShortlistSize ?? 10}
                  onChange={(value) => updateJob({ targetShortlistSize: value })}
                  suffix=" candidates"
                />
                <p className="text-xs text-slate-500">
                  We’ll use this later to suggest how many candidates to move forward and when to
                  ask for clarifications.
                </p>
              </Card>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <Card className="rounded-2xl p-5 space-y-3">
            <h3 className="text-base font-semibold text-slate-900">How we’ll use this</h3>
            <p className="text-sm text-slate-600">
              A quick summary of the rules you’ve set so far.
            </p>
            <div className="space-y-2">
              {summaryLines.map((line, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2 rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-700"
                >
                  <span className="mt-1 h-1.5 w-1.5 rounded-full bg-slate-400" />
                  {line}
                </div>
              ))}
            </div>
          </Card>
          <Card className="rounded-2xl p-5 space-y-3">
            <h4 className="text-sm font-semibold text-slate-900">Tips</h4>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>Keep hard filters lean; let soft signals rank the rest.</li>
              <li>Use bonus points for differentiators, not essentials.</li>
              <li>Adjust source weights to mirror the trust you have in each channel.</li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}

function SectionHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="space-y-1">
      <p className="inline-flex items-center rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
        {title}
      </p>
      <p className="text-sm text-gray-600">{subtitle}</p>
    </div>
  );
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1 rounded-xl border border-gray-200 bg-slate-50 px-4 py-3">
      <p className="text-xs uppercase tracking-[0.12em] text-gray-500">{label}</p>
      <p className="text-sm font-semibold text-gray-900">{value}</p>
    </div>
  );
}

function QuickChips({
  options,
  values,
  onAdd,
}: {
  options: string[];
  values: string[];
  onAdd: (value: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => onAdd(option)}
          className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
            values.includes(option)
              ? "bg-sky-100 text-sky-700"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          }`}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
