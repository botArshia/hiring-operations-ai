"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import {
  mockGlobalAnalyticsSummary,
  mockJobFunnelStats,
} from "@/data/mockAnalytics";
import { loadCandidates, loadDecisions, loadScoreCards } from "@/lib/persistence";
import { computeOverrideStats } from "@/lib/analytics";
import { loadJobs } from "@/lib/persistence";

const timeRanges = ["Last 7 days", "Last 30 days", "Last 90 days"] as const;

export default function AnalyticsPage() {
  const searchParams = useSearchParams();
  const queryJob = searchParams.get("job");
  const [selectedJob, setSelectedJob] = useState<string>(queryJob ?? "All jobs");
  const [timeRange, setTimeRange] = useState<(typeof timeRanges)[number]>("Last 30 days");
  const decisions = loadDecisions();
  const scoreCards = loadScoreCards();
  const jobs = loadJobs();
  const candidates = loadCandidates();

  const jobOptions = useMemo(
    () => ["All jobs", ...mockJobFunnelStats.map((job) => job.jobTitle)],
    [],
  );

  const filteredJobs = useMemo(() => {
    if (selectedJob === "All jobs") return mockJobFunnelStats;
    return mockJobFunnelStats.filter((job) => job.jobTitle === selectedJob);
  }, [selectedJob]);

  const overrideStats = useMemo(
    () => computeOverrideStats(jobs, candidates, scoreCards, decisions),
    [jobs, candidates, scoreCards, decisions],
  );
  const filteredOverrides = useMemo(() => {
    const jobIds = filteredJobs.map((j) => j.jobId);
    return overrideStats.filter((o) => jobIds.includes(o.jobId));
  }, [filteredJobs, overrideStats]);

  const summary = mockGlobalAnalyticsSummary;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics"
        subtitle="See how your hiring pipeline and AI triage are performing."
      />

      <div className="space-y-5">
        <Card className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="space-y-1">
              <label className="text-sm font-semibold text-gray-800">Job</label>
              <select
                value={selectedJob}
                onChange={(e) => setSelectedJob(e.target.value)}
                className="w-48 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 shadow-inner shadow-slate-100 focus:border-blue-400 focus:outline-none"
              >
                {jobOptions.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-sm font-semibold text-gray-800">Time range</label>
              <select
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value as (typeof timeRanges)[number])}
                className="w-44 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 shadow-inner shadow-slate-100 focus:border-blue-400 focus:outline-none"
              >
                {timeRanges.map((range) => (
                  <option key={range}>{range}</option>
                ))}
              </select>
            </div>
          </div>
          <p className="text-xs text-gray-500">
            Filters don’t change mocked data yet – this is a UI preview.
          </p>
        </Card>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryTile
            label="Total applications"
            value={summary.totalApplications.toLocaleString()}
            caption="Across all roles"
          />
          <SummaryTile
            label="Shortlisted"
            value={summary.totalShortlisted.toLocaleString()}
            caption="Candidates marked promising"
          />
          <SummaryTile
            label="Hires"
            value={summary.totalHired.toLocaleString()}
            caption="Converted to hires"
          />
          <SummaryTile
            label="Avg shortlist rate"
            value={`${summary.avgShortlistRate.toFixed(1)}%`}
            caption="Across all open roles"
          />
        </div>

        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-900">Job funnel</h3>
            <p className="text-xs text-gray-500">Per-role conversion and flow</p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full border-separate border-spacing-0 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-medium uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-3">Job title</th>
                  <th className="px-4 py-3">Applications</th>
                  <th className="px-4 py-3">Passed hard filters</th>
                  <th className="px-4 py-3">Reviewed by HR</th>
                  <th className="px-4 py-3">Shortlisted</th>
                  <th className="px-4 py-3">Sent to clarification</th>
                  <th className="px-4 py-3">Hired</th>
                  <th className="px-4 py-3">Shortlist rate</th>
                </tr>
              </thead>
              <tbody>
                {filteredJobs.map((job) => {
                  const shortlistRate =
                    job.applications > 0 ? (job.shortlisted / job.applications) * 100 : 0;
                  const rateColor =
                    shortlistRate > 30
                      ? "text-green-700"
                      : shortlistRate < 10
                      ? "text-amber-700"
                      : "text-gray-800";
                  return (
                    <tr key={job.jobId} className="border-t border-gray-200 last:border-b">
                      <td className="px-4 py-3 text-sm font-semibold text-gray-900">
                        <Link
                          href={`/candidates?job=${encodeURIComponent(job.jobTitle)}`}
                          className="text-blue-700 hover:text-blue-800"
                        >
                          {job.jobTitle}
                        </Link>
                        <p className="text-xs text-gray-500">
                          Avg review: {job.timeToFirstReviewHours.toFixed(1)} hrs
                        </p>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700">{job.applications}</td>
                      <td className="px-4 py-3 text-sm text-gray-700">
                        {job.passedHardFilters}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700">{job.reviewedByHR}</td>
                      <td className="px-4 py-3 text-sm text-gray-700">{job.shortlisted}</td>
                      <td className="px-4 py-3 text-sm text-gray-700">
                        {job.sentToClarification}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700">{job.hired}</td>
                      <td className={`px-4 py-3 text-sm font-semibold ${rateColor}`}>
                        {shortlistRate.toFixed(1)}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-gray-500">
            These numbers are mocked for now. In a real deployment, they’d be computed from actual
            applicant and decision logs.
          </p>
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-900">AI vs human decisions</h3>
            <p className="text-xs text-gray-500">Where AI and HR disagree</p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full border-separate border-spacing-0 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-medium uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-3">Job title</th>
                  <th className="px-4 py-3">AI rejected, human shortlisted</th>
                  <th className="px-4 py-3">AI shortlisted, human rejected</th>
                  <th className="px-4 py-3">Disagreement signal</th>
                </tr>
              </thead>
              <tbody>
                {filteredOverrides.map((item) => {
                  const total = item.aiReject_humanShortlist + item.aiShortlist_humanReject;
                  const highDisagreement = total >= 12;
                  return (
                    <tr key={item.jobId} className="border-t border-gray-200 last:border-b">
                      <td className="px-4 py-3 text-sm font-semibold text-gray-900">
                        {item.jobTitle}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700">
                        {item.aiReject_humanShortlist}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700">
                        {item.aiShortlist_humanReject}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-800">
                        <span
                          className={`mr-2 inline-block h-2 w-2 rounded-full ${
                            highDisagreement ? "bg-amber-500" : "bg-emerald-500"
                          }`}
                        />
                        {highDisagreement
                          ? "High disagreement – consider tuning criteria."
                          : "Low disagreement – AI and HR mostly aligned."}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}

function SummaryTile({
  label,
  value,
  caption,
}: {
  label: string;
  value: string;
  caption: string;
}) {
  return (
    <Card className="space-y-1">
      <p className="text-[11px] font-medium uppercase tracking-wide text-gray-500">{label}</p>
      <p className="text-2xl font-semibold text-gray-900">{value}</p>
      <p className="text-xs text-gray-500">{caption}</p>
    </Card>
  );
}
