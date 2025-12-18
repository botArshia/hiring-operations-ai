"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { PrimaryButton, SecondaryButton } from "@/components/ui/button";
import { JobConfig, JobStatus } from "@/types/job";
import { useEffect } from "react";

const statusCopy: Record<JobStatus, { label: string; className: string }> = {
  open: { label: "Open", className: "bg-green-50 text-green-700 border-green-200" },
  closed: { label: "Closed", className: "bg-red-50 text-red-700 border-red-200" },
  draft: { label: "Draft", className: "bg-amber-50 text-amber-700 border-amber-200" },
};

const defaultForm: Omit<
  JobConfig,
  | "id"
  | "status"
  | "hardCriteria"
  | "softCriteria"
  | "niceToHave"
  | "sourceWeights"
> = {
  title: "",
  department: "",
  location: "",
  employmentType: "Full-time",
  workMode: "Hybrid",
  salaryRange: { currency: "USD" },
  numOpenings: 1,
  jdText: "",
  jdLink: "",
};

const departments = ["Product", "Engineering", "Success", "People Ops", "Design"];
const workModes: JobConfig["workMode"][] = ["On-site", "Hybrid", "Remote"];
const employmentTypes: JobConfig["employmentType"][] = [
  "Full-time",
  "Part-time",
  "Contract",
  "Internship",
];

export default function JobsPage() {
  const router = useRouter();
  const [jobs, setJobs] = useState<JobConfig[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState(defaultForm);

  const candidateCounts = useMemo(
    () =>
      jobs.reduce<Record<string, number>>((acc, job, idx) => {
        acc[job.id] = 12 + idx * 7;
        return acc;
      }, {}),
    [jobs],
  );

  const resetForm = () => setForm(defaultForm);

  const fetchJobs = async () => {
    const res = await fetch("/api/jobs");
    const data = await res.json();
    setJobs(data);
  };

  useEffect(() => {
    fetchJobs().catch((e) => console.error("Failed to load jobs", e));
  }, []);

  const handleSubmit = async () => {
    const payload: Partial<JobConfig> = {
      ...form,
      status: "draft",
      hardCriteria: {
        minYearsExperience: 0,
        requiredSkills: [],
        requiredLocations: [],
        requiredDomains: [],
        mustHaveKeywords: [],
      },
      softCriteria: {
        preferredDomains: [],
        preferredCompanyStages: [],
        educationPreference: "No preference",
      },
      niceToHave: { bonusSkills: [], bonusExperiences: [] },
      sourceWeights: { referral: 1.3, direct: 1.1, jobBoard: 1.0 },
      targetShortlistSize: 10,
    };
    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const msg = await res.text();
        throw new Error(msg || `Request failed (${res.status})`);
      }
      const job = await res.json();
      setJobs((prev) => [job, ...prev]);
      setShowCreate(false);
      resetForm();
    } catch (e) {
      console.error("Create job failed", e);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Jobs"
        subtitle="Set up roles and define how we triage candidates."
        actions={
          <PrimaryButton onClick={() => setShowCreate(true)}>
            Create job
          </PrimaryButton>
        }
      />

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
        {jobs.map((job) => {
          const status = statusCopy[job.status];
          const candidateCount = candidateCounts[job.id] ?? 12;
          return (
            <Card
              key={job.id}
              className="cursor-pointer p-5 transition hover:-translate-y-0.5"
              onClick={() => router.push(`/jobs/${job.id}`)}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs uppercase tracking-[0.12em] text-gray-400">
                    {job.department}
                  </p>
                  <h3 className="text-[18px] font-semibold text-gray-900">
                    {job.title}
                  </h3>
                  <p className="text-sm text-gray-600">
                    {job.location} · {job.workMode}
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium ${status.className}`}
                >
                  {status.label}
                </span>
              </div>
              <div className="mt-3 flex items-center gap-3 text-sm text-gray-600">
                <span className="rounded-full bg-gray-50 px-3 py-1 text-xs font-semibold text-gray-700">
                  {job.employmentType}
                </span>
                <span className="text-xs text-gray-500">
                  {candidateCount} candidates (mocked)
                </span>
              </div>
              <div className="mt-4 flex items-center justify-between">
                <p className="text-xs text-gray-500">
                  Tap to view criteria & triage rules.
                </p>
                <SecondaryButton
                  onClick={(e) => {
                    e.stopPropagation();
                    router.push(`/jobs/${job.id}`);
                  }}
                  className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 hover:bg-blue-100"
                >
                  Edit criteria
                </SecondaryButton>
              </div>
            </Card>
          );
        })}
      </div>

      {showCreate ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-[var(--border)] bg-white p-6 shadow-lg">
            <div className="space-y-1">
              <h3 className="text-lg font-semibold text-slate-900">New job</h3>
              <p className="text-sm text-slate-600">
                Quick setup — you can refine criteria after creating.
              </p>
            </div>

            <div className="mt-4 grid gap-3">
              <div className="space-y-1">
                <label className="text-sm font-semibold text-slate-800">
                  Title
                </label>
                <input
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm text-slate-800 shadow-inner shadow-slate-100 focus:border-sky-400 focus:outline-none"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-slate-800">
                    Department
                  </label>
                  <select
                    value={form.department}
                    onChange={(e) =>
                      setForm({ ...form, department: e.target.value })
                    }
                    className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm text-slate-800 shadow-inner shadow-slate-100 focus:border-sky-400 focus:outline-none"
                  >
                    <option value="">Select</option>
                    {departments.map((dept) => (
                      <option key={dept}>{dept}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-slate-800">
                    Location
                  </label>
                  <input
                    value={form.location}
                    onChange={(e) =>
                      setForm({ ...form, location: e.target.value })
                    }
                    className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm text-slate-800 shadow-inner shadow-slate-100 focus:border-sky-400 focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-slate-800">
                    Work mode
                  </label>
                  <select
                    value={form.workMode}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        workMode: e.target.value as JobConfig["workMode"],
                      })
                    }
                    className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm text-slate-800 shadow-inner shadow-slate-100 focus:border-sky-400 focus:outline-none"
                  >
                    {workModes.map((mode) => (
                      <option key={mode}>{mode}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-slate-800">
                    Employment type
                  </label>
                  <select
                    value={form.employmentType}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        employmentType: e.target
                          .value as JobConfig["employmentType"],
                      })
                    }
                    className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm text-slate-800 shadow-inner shadow-slate-100 focus:border-sky-400 focus:outline-none"
                  >
                    {employmentTypes.map((type) => (
                      <option key={type}>{type}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="mt-5 space-y-3 rounded-xl border border-[var(--border)] bg-slate-50/60 p-5">
              <div className="space-y-1">
                <label className="text-sm font-semibold text-slate-800">
                  Job description
                </label>
                <div className="space-y-2">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
                      Paste job description (recommended)
                    </label>
                    <textarea
                      value={form.jdText ?? ""}
                      onChange={(e) => setForm({ ...form, jdText: e.target.value })}
                      rows={7}
                      placeholder="Paste the full JD here."
                      className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm text-slate-800 shadow-inner shadow-slate-100 focus:border-sky-400 focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
                      Or paste JD link
                    </label>
                    <input
                      value={form.jdLink ?? ""}
                      onChange={(e) => setForm({ ...form, jdLink: e.target.value })}
                      placeholder="https://ema.com/careers/backend-engineer"
                      className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm text-slate-800 shadow-inner shadow-slate-100 focus:border-sky-400 focus:outline-none"
                    />
                    <p className="text-xs text-slate-500">
                      We’ll fetch details from this link to prefill criteria.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <SecondaryButton
                onClick={() => {
                  setShowCreate(false);
                  resetForm();
                }}
              >
                Cancel
              </SecondaryButton>
              <PrimaryButton onClick={handleSubmit}>Create job</PrimaryButton>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
