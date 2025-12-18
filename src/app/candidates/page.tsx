"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable @typescript-eslint/no-unused-vars */
import { useCallback, useMemo, useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { PrimaryButton, SecondaryButton } from "@/components/ui/button";
import { HardStatusPill, SourceTag, getScoreColor } from "@/components/ui/candidate-status";
import { CandidateDetailDrawer } from "@/components/candidates/candidate-detail-drawer";
import { DecisionReasonModal } from "@/components/candidates/decision-reason-modal";
import {
  CandidateStatus,
  CandidateProfile,
  ScoreCard,
  CandidateSource,
} from "@/types/candidate";
import { Decision, DecisionAction, DecisionReasonCode } from "@/types/decision";
import { useFetch } from "@/lib/hooks/useFetch";
import { useRef } from "react";

type CandidateWithStatus = CandidateProfile & { status: CandidateStatus };

const statusFilters: CandidateStatus[] = [
  "New",
  "To Review",
  "Shortlisted",
  "Rejected",
  "Needs Clarification",
];
const hardFilters = ["PASS", "BORDERLINE", "FAIL"] as const;

export default function CandidatesPage() {
  const searchParams = useSearchParams();
  const queryJob = searchParams.get("job");

  const transformCandidates = useCallback((list: unknown) => {
    return (list as CandidateWithStatus[]).map((c) => ({
      ...c,
      jobTitle: (c as any).jobTitle ?? "",
      lastUpdatedAt: (c as any).updatedAt ?? new Date().toISOString(),
    }));
  }, []);

  const { data: candidates, isLoading, error, setData: setCandidates } = useFetch<
    CandidateWithStatus[]
  >("/api/candidates", {
    transform: transformCandidates,
  });
  const [scoreCardMap, setScoreCardMap] = useState<Record<string, ScoreCard>>({});

  // Load persisted scores from candidates
  useEffect(() => {
    if (candidates) {
      const newScoreMap: Record<string, ScoreCard> = {};
      candidates.forEach((c) => {
        if ((c as any).scoreCard) {
          newScoreMap[c.id] = (c as any).scoreCard;
        }
      });
      setScoreCardMap((prev) => ({ ...prev, ...newScoreMap }));
    }
  }, [candidates]);
  const [scoringId, setScoringId] = useState<string | null>(null);
  const { data: decisions, setData: setDecisions } = useFetch<Decision[]>("/api/decisions", {
    enabled: false, // not implemented API yet, keep local list
    transform: (list) => list as Decision[],
  });

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [jobFilter, setJobFilter] = useState<string>(queryJob ?? "All");
  const [statusFilter, setStatusFilter] = useState<CandidateStatus | "All">("All");
  const [hardFilter, setHardFilter] = useState<"All" | "PASS" | "BORDERLINE" | "FAIL">("All");
  const [minScore, setMinScore] = useState<number>(0);
  const [maxScore, setMaxScore] = useState<number>(100);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [decisionModal, setDecisionModal] = useState<{ action: DecisionAction; open: boolean }>({
    action: "SHORTLIST",
    open: false,
  });
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cvInputRef = useRef<HTMLInputElement | null>(null);
  const bulkCvInputRef = useRef<HTMLInputElement | null>(null);
  const [isUploadingCV, setIsUploadingCV] = useState(false);
  const [uploadMessage, setUploadMessage] = useState<string | null>(null);
  const [showJobSelector, setShowJobSelector] = useState(false);
  const [pendingCVFile, setPendingCVFile] = useState<File | null>(null);
  const [pendingBulkCVFiles, setPendingBulkCVFiles] = useState<File[]>([]);
  const [availableJobs, setAvailableJobs] = useState<{id: string; title: string}[]>([]);
  const [selectedJobForUpload, setSelectedJobForUpload] = useState<string>("");
  const [uploadSource, setUploadSource] = useState<CandidateSource>("Direct");
  const [bulkUploadProgress, setBulkUploadProgress] = useState<{current: number; total: number} | null>(null);

  const records = candidates ?? [];
  const jobOptions = useMemo(() => {
    const titles = Array.from(new Set(records.map((r) => r.jobTitle)));
    return ["All", ...titles];
  }, [records]);

  const filtered = useMemo(() => {
    return records.filter((candidate) => {
      const score = scoreCardMap[candidate.id]?.softScore ?? 0;
      const matchesSearch =
        candidate.name.toLowerCase().includes(search.toLowerCase()) ||
        candidate.jobTitle.toLowerCase().includes(search.toLowerCase());
      const matchesJob = jobFilter === "All" || candidate.jobTitle === jobFilter;
      const matchesStatus = statusFilter === "All" || candidate.status === statusFilter;
      const matchesScore = score >= minScore && score <= maxScore;
      const matchesHard =
        hardFilter === "All" || scoreCardMap[candidate.id]?.hardFilterStatus === hardFilter;
      return matchesSearch && matchesJob && matchesStatus && matchesScore && matchesHard;
    });
  }, [records, scoreCardMap, search, jobFilter, statusFilter, minScore, maxScore, hardFilter]);

  const selected = selectedId ? filtered.find((c) => c.id === selectedId) ?? null : null;
  const selectedCard = selected ? scoreCardMap[selected.id] ?? null : null;

  const hasCandidates = filtered.length > 0;

  const toggleSelectAll = (checked: boolean) => {
    if (!checked) {
      setSelectedIds(new Set());
      return;
    }
    setSelectedIds(new Set(filtered.map((c) => c.id)));
  };

  const toggleSelectOne = (id: string, checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  const shortlistedCandidates = filtered.filter((c) => c.status === "Shortlisted");
  const selectedCandidates =
    selectedIds.size > 0
      ? shortlistedCandidates.filter((c) => selectedIds.has(c.id))
      : shortlistedCandidates;

  const downloadCsv = async () => {
    const params = new URLSearchParams();
    params.set("status", "Shortlisted");
    if (jobFilter !== "All") params.set("jobId", jobFilter);
    const res = await fetch(`/api/candidates?${params.toString()}`);
    const shortlisted = await res.json();
    const rows = [
      [
        "Candidate Name",
        "Job Title",
        "Status",
        "Email",
        "Source",
        "Location",
        "Current Title",
        "Current Company",
        "Explicit Skills",
        "Inferred Skills",
        "Candidate Link",
      ],
      ...shortlisted.map((c: any) => {
        const safe = (val: string | number | undefined) =>
          typeof val === "string" ? `"${val.replace(/"/g, '""')}"` : val ?? "";
        return [
          safe(c.name),
          safe(c.jobTitle ?? ""),
          safe(c.status),
          safe(c.email ?? ""),
          safe(c.source ?? ""),
          safe(c.location ?? ""),
          safe(c.currentTitle ?? ""),
          safe(c.currentCompany ?? ""),
          safe((c.explicitSkills ?? []).join(", ")),
          safe((c.inferredSkills ?? []).join(", ")),
          safe(`/candidates/${c.id}`),
        ];
      }),
    ]
      .map((row) => row.join(","))
      .join("\n");

    const blob = new Blob([rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const date = new Date().toISOString().slice(0, 10);
    const jobSlug =
      jobFilter === "All" ? "all-jobs" : jobFilter.toLowerCase().replace(/\s+/g, "-");
    const link = document.createElement("a");
    link.href = url;
    link.download = `ema-shortlist-${jobSlug}-${date}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const importCsv = (text: string) => {
    const lines = text.split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) return;
    const [headerLine, ...rows] = lines;
    const headers = headerLine.split(",").map((h) => h.trim().toLowerCase());
    const records: any[] = rows.map((line) => {
      const cols = line.split(",");
      const obj: any = {};
      headers.forEach((h, idx) => {
        obj[h] = cols[idx]?.replace(/^"|"$/g, "");
      });
      return obj;
    });
    const payload = records.map((r) => ({
      name: r["name"] ?? r["candidate name"],
      email: r["email"],
      jobTitle: r["job"] ?? r["job title"],
      source: r["source"] ?? "Direct",
      yearsOfExperience: r["yoe"] ? Number(r["yoe"]) : undefined,
      location: r["location"],
      explicitSkills: r["skills"] ? r["skills"].split(";").map((s: string) => s.trim()) : [],
    }));
    fetch("/api/import-candidates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }).then(() => {
      // refresh list
      fetch("/api/candidates")
        .then((r) => r.json())
        .then((data) => setCandidates(data))
        .catch((e) => console.error("Refresh candidates failed", e));
    });
  };

  const handleCVUpload = async (file: File, jobId: string) => {
    setIsUploadingCV(true);
    setUploadMessage("Parsing CV with AI...");
    
    try {
      // Parse CV with AI
      const formData = new FormData();
      formData.append("file", file);
      
      const parseRes = await fetch("/api/ai/parse-cv", {
        method: "POST",
        body: formData,
      });
      
      if (!parseRes.ok) {
        const err = await parseRes.json();
        throw new Error(err.error || "Failed to parse CV");
      }
      
      const { profile } = await parseRes.json();
      const safeProfile = {
        name: profile?.name?.trim() || file.name.replace(/\.[^/.]+$/, "") || "Unnamed candidate",
        email: profile?.email ?? null,
        currentTitle: profile?.currentTitle ?? null,
        currentCompany: profile?.currentCompany ?? null,
        yearsOfExperience: profile?.yearsOfExperience ?? null,
        location: profile?.location ?? null,
        linkedInUrl: profile?.linkedInUrl ?? null,
        portfolioUrl: profile?.portfolioUrl ?? null,
        explicitSkills: Array.isArray(profile?.explicitSkills) ? profile.explicitSkills.filter(Boolean) : [],
        inferredSkills: Array.isArray(profile?.inferredSkills) ? profile.inferredSkills.filter(Boolean) : [],
      };
      
      setUploadMessage("Creating candidate...");
      
      // Create candidate
      const candidateRes = await fetch("/api/candidates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...safeProfile,
          jobId,
          source: uploadSource,
          status: "New",
        }),
      });
      
      if (!candidateRes.ok) {
        throw new Error("Failed to create candidate");
      }
      
      const newCandidate = await candidateRes.json();
      
      // Refresh candidates list
      const listRes = await fetch("/api/candidates");
      const updatedList = await listRes.json();
      setCandidates(updatedList);
      
      // Fetch job info for the message
      const jobRes = await fetch(`/api/jobs/${jobId}`);
      const jobInfo = await jobRes.json();
      
      setUploadMessage(`✅ Added ${profile.name || "candidate"} for ${jobInfo.title || "position"}!`);
      
      // Auto-select the new candidate
      setSelectedId(newCandidate.id);
      
      setTimeout(() => setUploadMessage(null), 3000);
    } catch (e) {
      console.error("CV upload failed", e);
      setUploadMessage(`❌ ${e instanceof Error ? e.message : "Failed to upload CV"}`);
      setTimeout(() => setUploadMessage(null), 4000);
    } finally {
      setIsUploadingCV(false);
    }
  };

  const handleBulkCVUpload = async (files: File[], jobId: string) => {
    setIsUploadingCV(true);
    setBulkUploadProgress({ current: 0, total: files.length });
    
    const results: { success: number; failed: number } = { success: 0, failed: 0 };
    
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      setBulkUploadProgress({ current: i + 1, total: files.length });
      setUploadMessage(`Processing CV ${i + 1} of ${files.length}: ${file.name}`);
      
      try {
        // Parse CV with AI
        const formData = new FormData();
        formData.append("file", file);
        
        const parseRes = await fetch("/api/ai/parse-cv", {
          method: "POST",
          body: formData,
        });
        
        if (!parseRes.ok) {
          throw new Error("Failed to parse CV");
        }
        
        const { profile } = await parseRes.json();
        const safeProfile = {
          name: profile?.name?.trim() || file.name.replace(/\.[^/.]+$/, "") || "Unnamed candidate",
          email: profile?.email ?? null,
          currentTitle: profile?.currentTitle ?? null,
          currentCompany: profile?.currentCompany ?? null,
          yearsOfExperience: profile?.yearsOfExperience ?? null,
          location: profile?.location ?? null,
          linkedInUrl: profile?.linkedInUrl ?? null,
          portfolioUrl: profile?.portfolioUrl ?? null,
          explicitSkills: Array.isArray(profile?.explicitSkills) ? profile.explicitSkills.filter(Boolean) : [],
          inferredSkills: Array.isArray(profile?.inferredSkills) ? profile.inferredSkills.filter(Boolean) : [],
        };
        
        // Create candidate
        const candidateRes = await fetch("/api/candidates", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...safeProfile,
            jobId,
            source: uploadSource,
            status: "New",
          }),
        });
        
        if (!candidateRes.ok) {
          throw new Error("Failed to create candidate");
        }
        
        results.success++;
      } catch (e) {
        console.error(`Failed to process ${file.name}:`, e);
        results.failed++;
      }
    }
    
    // Refresh candidates list
    const listRes = await fetch("/api/candidates");
    const updatedList = await listRes.json();
    setCandidates(updatedList);
    
    setBulkUploadProgress(null);
    setUploadMessage(`✅ Bulk upload complete: ${results.success} successful, ${results.failed} failed`);
    setTimeout(() => setUploadMessage(null), 5000);
    setIsUploadingCV(false);
  };

  const handleScoreWithAI = async (candidateId: string, jobId: string) => {
    setScoringId(candidateId);
    try {
      const res = await fetch("/api/ai/score", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidateId, jobId }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to score");
      }
      const scoreCard = await res.json() as ScoreCard;
      setScoreCardMap((prev) => ({ ...prev, [candidateId]: scoreCard }));
      
      // Update candidate status based on score
      const newStatus = scoreCard.hardFilterStatus === "FAIL" 
        ? "Rejected" 
        : scoreCard.needsClarification 
          ? "Needs Clarification" 
          : "To Review";
      
      setCandidates((prev) =>
        (prev ?? []).map((c) => (c.id === candidateId ? { ...c, status: newStatus as CandidateStatus } : c))
      );
    } catch (e) {
      console.error("AI scoring failed", e);
      alert(e instanceof Error ? e.message : "Failed to score candidate");
    } finally {
      setScoringId(null);
    }
  };

  const handleRescore = async (candidateId: string) => {
    setScoringId(candidateId);
    try {
      const res = await fetch("/api/ai/rescore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidateId }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to rescore");
      }
      const scoreCard = await res.json() as ScoreCard;
      setScoreCardMap((prev) => ({ ...prev, [candidateId]: scoreCard }));
      setScorePreferenceMap((prev) => ({ ...prev, [candidateId]: prev[candidateId] ?? "AI" }));
    } catch (e) {
      console.error("AI rescore failed", e);
      alert(e instanceof Error ? e.message : "Failed to rescore candidate");
    } finally {
      setScoringId(null);
    }
  };

  const handleDecision = (action: DecisionAction) => {
    setDecisionModal({ action, open: true });
  };

  const submitDecision = async (reasonCode: DecisionReasonCode, reasonText?: string) => {
    if (!selected) {
      setDecisionModal((prev) => ({ ...prev, open: false }));
      return;
    }
    const newStatus: CandidateStatus =
      decisionModal.action === "SHORTLIST"
        ? "Shortlisted"
        : decisionModal.action === "REJECT"
        ? "Rejected"
        : "Needs Clarification";

    // Update status + create decision in backend
    await fetch(`/api/decisions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        candidateId: selected.id,
        jobId: selected.jobId,
        action: decisionModal.action,
        reasonCode,
        reasonText,
        status: newStatus,
      }),
    });

    setCandidates((prev) =>
      (prev ?? []).map((c) => (c.id === selected.id ? { ...c, status: newStatus } : c)),
    );
    const decision: Decision = {
      id: `dec-${Date.now()}`,
      candidateId: selected.id,
      jobId: selected.jobId,
      action: decisionModal.action,
      reasonCode,
      reasonText,
      actor: "HR",
      createdAt: new Date().toISOString(),
      previousScore: selectedCard?.softScore,
    };
    setDecisions((prev) => ([...(prev ?? []), decision] as Decision[]));
    setDecisionModal((prev) => ({ ...prev, open: false }));
  };

  const decisionsList = decisions ?? [];

  const getScoreDelta = (candidateId: string) => {
    const last = [...decisionsList].reverse().find((d) => d.candidateId === candidateId && d.previousScore !== undefined && d.newScore !== undefined);
    if (!last || last.previousScore === undefined || last.newScore === undefined) return null;
    return { previous: last.previousScore, next: last.newScore };
  };

  const wasClarified = (candidateId: string) =>
    decisionsList.some((d) => d.candidateId === candidateId && d.action === "NEEDS_CLARIFICATION");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Candidates"
        subtitle="All applicants with AI scores across your roles."
        actions={
          <div className="flex gap-2">
            <button
              onClick={() => cvInputRef.current?.click()}
              disabled={isUploadingCV}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-500 to-purple-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:from-violet-600 hover:to-purple-700 disabled:opacity-50"
            >
              {isUploadingCV && !bulkUploadProgress ? (
                <>
                  <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Processing...
                </>
              ) : (
                <>
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
                  </svg>
                  Upload CV (AI)
                </>
              )}
            </button>
            <button
              onClick={() => bulkCvInputRef.current?.click()}
              disabled={isUploadingCV}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-blue-500 to-cyan-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:from-blue-600 hover:to-cyan-700 disabled:opacity-50"
            >
              {bulkUploadProgress ? (
                <>
                  <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  {bulkUploadProgress.current}/{bulkUploadProgress.total}
                </>
              ) : (
                <>
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                  </svg>
                  Bulk Upload CVs
                </>
              )}
            </button>
            <input
              ref={cvInputRef}
              type="file"
              accept=".pdf,.doc,.docx,.txt"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                
                // Fetch available jobs (only open jobs)
                const jobsRes = await fetch("/api/jobs");
                const allJobs = await jobsRes.json();
                const jobs = allJobs.filter((j: any) => j.status === "open");
                
                if (jobs.length === 0) {
                  alert("No open jobs available. Please open a job before uploading CVs.");
                  e.target.value = "";
                  return;
                }
                
                setAvailableJobs(jobs.map((j: any) => ({ id: j.id, title: j.title })));
                setPendingCVFile(file);
                setSelectedJobForUpload(jobFilter !== "All" ? jobFilter : jobs[0].id);
                setShowJobSelector(true);
                e.target.value = "";
              }}
            />
            <input
              ref={bulkCvInputRef}
              type="file"
              accept=".pdf,.doc,.docx,.txt"
              multiple
              className="hidden"
              onChange={async (e) => {
                const files = Array.from(e.target.files || []);
                if (files.length === 0) return;
                
                // Fetch available jobs (only open jobs)
                const jobsRes = await fetch("/api/jobs");
                const allJobs = await jobsRes.json();
                const jobs = allJobs.filter((j: any) => j.status === "open");
                
                if (jobs.length === 0) {
                  alert("No open jobs available. Please open a job before uploading CVs.");
                  e.target.value = "";
                  return;
                }
                
                setAvailableJobs(jobs.map((j: any) => ({ id: j.id, title: j.title })));
                setPendingBulkCVFiles(files);
                setSelectedJobForUpload(jobFilter !== "All" ? jobFilter : jobs[0].id);
                setShowJobSelector(true);
                e.target.value = "";
              }}
            />
            <SecondaryButton onClick={downloadCsv}>Export CSV</SecondaryButton>
            <SecondaryButton onClick={() => fileInputRef.current?.click()}>
              Import CSV
            </SecondaryButton>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const text = await file.text();
                importCsv(text);
                e.target.value = "";
              }}
            />
          </div>
        }
      />
      
      {uploadMessage && (
        <div className={`rounded-xl border px-4 py-3 text-sm font-medium shadow-sm ${
          uploadMessage.startsWith("✅") 
            ? "border-green-200 bg-green-50 text-green-800"
            : uploadMessage.startsWith("❌")
            ? "border-red-200 bg-red-50 text-red-800"
            : "border-violet-200 bg-violet-50 text-violet-800"
        }`}>
          {uploadMessage}
        </div>
      )}

      <Card className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-[220px] flex-1 space-y-1">
            <label className="text-sm font-semibold text-gray-700">
              Search by name or role
            </label>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="e.g. Priya or Backend"
              className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 shadow-inner shadow-slate-100 focus:border-blue-400 focus:outline-none"
            />
          </div>
          <div className="min-w-[160px] space-y-1">
            <label className="text-sm font-semibold text-gray-700">Job</label>
            <select
              value={jobFilter}
              onChange={(e) => setJobFilter(e.target.value)}
              className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 shadow-inner shadow-slate-100 focus:border-blue-400 focus:outline-none"
            >
              {jobOptions.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </div>
          <div className="min-w-[180px] space-y-1">
            <label className="text-sm font-semibold text-gray-700">
              Score range
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={0}
                max={100}
                value={minScore}
                onChange={(e) => setMinScore(Number(e.target.value))}
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 shadow-inner shadow-slate-100 focus:border-blue-400 focus:outline-none"
              />
              <input
                type="number"
                min={0}
                max={100}
                value={maxScore}
                onChange={(e) => setMaxScore(Number(e.target.value))}
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 shadow-inner shadow-slate-100 focus:border-blue-400 focus:outline-none"
              />
            </div>
            <p className="text-xs text-gray-500">0–100 default; adjust to narrow the list.</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <FilterPills
            label="Status"
            options={["All", ...statusFilters]}
            active={statusFilter}
            onSelect={(val) => setStatusFilter(val as CandidateStatus | "All")}
          />
          <FilterPills
            label="Hard filter"
            options={["All", ...hardFilters]}
            active={hardFilter}
            onSelect={(val) => setHardFilter(val as typeof hardFilter)}
          />
          <LinkHint
            label="View job analytics"
            href={`/analytics${jobFilter !== "All" ? `?job=${encodeURIComponent(jobFilter)}` : ""}`}
          />
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <SecondaryButton onClick={downloadCsv}>
              Export shortlist (CSV)
            </SecondaryButton>
            <div className="group relative">
              <svg className="h-5 w-5 text-slate-400 cursor-help" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 16v-4m0-4h.01" />
              </svg>
              <span className="invisible group-hover:visible absolute left-6 top-0 z-10 w-80 rounded-lg border border-slate-200 bg-white p-3 text-xs font-normal text-slate-700 shadow-lg">
                <strong>Export:</strong> Downloads all shortlisted candidates as a CSV file with their details, scores, and skills. Use this to share candidate info with your team or import into tools like Notion, Airtable, or your ATS.
              </span>
            </div>
          </div>
          <div className="rounded-lg border border-dashed border-gray-200 bg-slate-50 px-3 py-2 text-xs text-gray-600">
            <p className="font-semibold text-gray-800">💡 CSV Import & Export</p>
            <p className="mt-1">
              <strong>Import CSV:</strong> Upload a CSV with columns: name, email, job title, source, location, skills (semicolon-separated). This lets you bulk-add candidates without manually entering data.
            </p>
            <p className="mt-2">
              <strong>Export CSV:</strong> Download shortlisted candidates to import into Notion, Airtable, or your ATS. In Notion, create a database and use &quot;Merge with CSV&quot; to build a hiring pipeline.
            </p>
          </div>
        </div>
      </Card>

      {!isLoading && candidates && candidates.length === 0 ? (
        <EmptyState
          title="No candidates yet"
          description="Add them manually or import from CSV."
          ctaLabel="Reset filters"
          onCtaClick={() => {
            setSearch("");
            setJobFilter("All");
            setStatusFilter("All");
            setHardFilter("All");
            setMinScore(0);
            setMaxScore(100);
          }}
        />
      ) : !hasCandidates ? (
        <EmptyState
          title="No candidates match these filters"
          description="Adjust filters or reset to see all applicants."
          ctaLabel="Reset filters"
          onCtaClick={() => {
            setSearch("");
            setJobFilter("All");
            setStatusFilter("All");
            setHardFilter("All");
            setMinScore(0);
            setMaxScore(100);
          }}
        />
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="min-w-full border-separate border-spacing-0 text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-3">
                    <input
                      type="checkbox"
                      aria-label="Select all"
                      checked={
                        selectedIds.size > 0 &&
                        filtered.length > 0 &&
                        filtered.every((c) => selectedIds.has(c.id))
                      }
                      onChange={(e) => toggleSelectAll(e.target.checked)}
                    />
                  </th>
                  <th className="px-4 py-3 font-semibold">Name</th>
                  <th className="px-4 py-3 font-semibold">Job</th>
                  <th className="px-4 py-3 font-semibold">AI Score</th>
                  <th className="px-4 py-3 font-semibold">Hard</th>
                  <th className="px-4 py-3 font-semibold">Source</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Updated</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((candidate) => {
                  const score = scoreCardMap[candidate.id]?.softScore ?? 0;
                  const hardStatus = scoreCardMap[candidate.id]?.hardFilterStatus ?? "PASS";
                  const lastUpdated = formatRelativeTime(candidate.lastUpdatedAt);
                  const isSelected = selected?.id === candidate.id;
                  const delta = getScoreDelta(candidate.id);
                  const clarified = wasClarified(candidate.id);
                  return (
                    <tr
                      key={candidate.id}
                      className={`border-t border-gray-200 last:border-b transition ${
                        isSelected ? "bg-blue-50" : "hover:bg-gray-50"
                      }`}
                      onClick={() => setSelectedId(candidate.id)}
                    >
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.has(candidate.id)}
                          onChange={(e) => {
                            e.stopPropagation();
                            toggleSelectOne(candidate.id, e.target.checked);
                          }}
                          onClick={(e) => e.stopPropagation()}
                          aria-label={`Select ${candidate.name}`}
                        />
                      </td>
                      <td className="px-4 py-3 text-sm font-semibold text-gray-900">
                        {candidate.name}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700">
                        {candidate.jobTitle}
                      </td>
                      <td className="px-4 py-3">
                        {scoringId === candidate.id ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-3 py-1 text-xs font-semibold text-violet-700">
                            <span className="h-2 w-2 animate-spin rounded-full border-2 border-violet-600 border-t-transparent" />
                            Scoring...
                          </span>
                        ) : scoreCardMap[candidate.id] ? (
                          <>
                            <span
                              className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${getScoreColor(
                                score,
                              )}`}
                            >
                              {score}
                            </span>
                            {delta ? (
                              <span className="ml-2 text-[11px] font-semibold text-blue-700">
                                {delta.previous}→{delta.next}
                              </span>
                            ) : null}
                            {clarified ? (
                              <span className="ml-2 inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                                Q&A updated
                              </span>
                            ) : null}
                          </>
                        ) : (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleScoreWithAI(candidate.id, candidate.jobId);
                            }}
                            className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-3 py-1 text-xs font-semibold text-violet-700 hover:bg-violet-200 transition"
                          >
                            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
                            </svg>
                            Score
                          </button>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <HardStatusPill status={hardStatus} />
                      </td>
                      <td className="px-4 py-3">
                        <SourceTag source={candidate.source} />
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                          {candidate.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500">{lastUpdated}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <CandidateDetailDrawer
        candidate={selected ?? null}
        scoreCard={selectedCard}
        isOpen={!!selected}
        onClose={() => setSelectedId(null)}
        onAction={(a) => handleDecision(a)}
        onRescore={handleRescore}
        onScoreWithAI={handleScoreWithAI}
        isScoring={scoringId === selected?.id}
        scoreLoadingId={scoringId}
        onOpenDecision={(a) => handleDecision(a)}
        lastScoreDelta={selected ? getScoreDelta(selected.id) : null}
        wasClarified={selected ? wasClarified(selected.id) : false}
      />

      <DecisionReasonModal
        open={decisionModal.open}
        action={decisionModal.action}
        onCancel={() => setDecisionModal((prev) => ({ ...prev, open: false }))}
        onSubmit={submitDecision}
      />

      {showJobSelector && (pendingCVFile || pendingBulkCVFiles.length > 0) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-white p-6 shadow-lg">
            <div className="space-y-1">
              <h3 className="text-lg font-semibold text-slate-900">
                {pendingBulkCVFiles.length > 0 
                  ? `Select job for ${pendingBulkCVFiles.length} candidates`
                  : "Select job for candidate"
                }
              </h3>
              <p className="text-sm text-slate-600">
                Which position {pendingBulkCVFiles.length > 0 ? "are these candidates" : "is this candidate"} applying for?
              </p>
            </div>

            <div className="mt-4 space-y-3">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-800">
                  Job position
                </label>
                <select
                  value={selectedJobForUpload}
                  onChange={(e) => setSelectedJobForUpload(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm text-slate-800 shadow-inner shadow-slate-100 focus:border-sky-400 focus:outline-none"
                >
                  {availableJobs.map((job) => (
                    <option key={job.id} value={job.id}>
                      {job.title}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-800">
                  Source
                </label>
                <select
                  value={uploadSource}
                  onChange={(e) => setUploadSource(e.target.value as CandidateSource)}
                  className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm text-slate-800 shadow-inner shadow-slate-100 focus:border-sky-400 focus:outline-none"
                >
                  <option value="Referral">Referral</option>
                  <option value="Direct">Direct</option>
                  <option value="JobBoard">Job board</option>
                  <option value="Internal">Internal outreach</option>
                </select>
              </div>
              {pendingBulkCVFiles.length > 0 && (
                <div className="rounded-lg border border-violet-100 bg-violet-50 px-3 py-2 text-xs text-violet-800">
                  📁 {pendingBulkCVFiles.length} files selected. Each will be parsed with AI and added to the selected job.
                </div>
              )}
              <div className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-xs text-blue-800">
                💡 {pendingBulkCVFiles.length > 0 ? "All candidates" : "The candidate"} will be parsed and scored against this job&apos;s criteria
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <SecondaryButton
                onClick={() => {
                  setShowJobSelector(false);
                  setPendingCVFile(null);
                  setPendingBulkCVFiles([]);
                }}
              >
                Cancel
              </SecondaryButton>
              <PrimaryButton
                onClick={async () => {
                  setShowJobSelector(false);
                  if (pendingBulkCVFiles.length > 0 && selectedJobForUpload) {
                    await handleBulkCVUpload(pendingBulkCVFiles, selectedJobForUpload);
                    setPendingBulkCVFiles([]);
                  } else if (pendingCVFile && selectedJobForUpload) {
                    await handleCVUpload(pendingCVFile, selectedJobForUpload);
                    setPendingCVFile(null);
                  }
                }}
              >
                {pendingBulkCVFiles.length > 0 
                  ? `Upload & Parse ${pendingBulkCVFiles.length} CVs` 
                  : "Upload & Parse CV"
                }
              </PrimaryButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function FilterPills({
  label,
  options,
  active,
  onSelect,
}: {
  label: string;
  options: readonly string[];
  active: string;
  onSelect: (value: string) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
        {label}
      </span>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => onSelect(option)}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              active === option
                ? "bg-sky-100 text-sky-700 shadow-sm"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}

function LinkHint({ label, href }: { label: string; href: string }) {
  return (
    <a className="text-xs font-semibold text-blue-700 hover:text-blue-800" href={href}>
      {label}
    </a>
  );
}

function formatRelativeTime(isoDate: string) {
  const diff = Date.now() - new Date(isoDate).getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  if (days <= 0) return "Updated today";
  if (days === 1) return "Updated 1 day ago";
  return `Updated ${days} days ago`;
}
