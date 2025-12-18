/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable @typescript-eslint/no-unused-vars */
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { PrimaryButton, SecondaryButton } from "@/components/ui/button";
import { SourceTag, HardStatusPill, getScoreColor } from "@/components/ui/candidate-status";
import { ClarificationCycle, ClarificationQuestion, ClarificationStatus } from "@/types/clarification";
import { Decision } from "@/types/decision";
import { CandidateProfile, ScoreCard } from "@/types/candidate";
import { useFetch } from "@/lib/hooks/useFetch";

const statusFilters: ClarificationStatus[] = ["Draft", "Scheduled", "Sent", "Responded"];

export default function ClarificationPage() {
  const searchParams = useSearchParams();
  const queryCandidateId = searchParams.get("candidateId");

  const transformCycles = useCallback((d: unknown) => d as ClarificationCycle[], []);

  const { data: cyclesData, setData: setCycles } = useFetch<ClarificationCycle[]>(
    "/api/clarifications",
    { transform: transformCycles },
  );
  const cycles = cyclesData ?? [];
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<ClarificationStatus | "All">("All");
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [scoreCardMap, setScoreCardMap] = useState<Record<string, ScoreCard>>({});
  const [decisions, setDecisions] = useState<Decision[]>([]);

  const { data: candidatesData } = useFetch<CandidateProfile[]>("/api/candidates");
  const candidateMap = useMemo(
    () => Object.fromEntries((candidatesData ?? []).map((c) => [c.id, c] as const)),
    [candidatesData],
  );
  const scoreMap = useMemo(
    () => Object.fromEntries(Object.values(scoreCardMap).map((s) => [s.candidateId, s] as const)),
    [scoreCardMap],
  );

  const filteredCycles = useMemo(() => {
    return cycles.filter((cycle) => {
      const candidate = candidateMap[cycle.candidateId];
      const matchesStatus = statusFilter === "All" || cycle.status === statusFilter;
      const matchesSearch =
        !search ||
        candidate?.name.toLowerCase().includes(search.toLowerCase()) ||
        candidate?.jobTitle.toLowerCase().includes(search.toLowerCase());
      return matchesStatus && matchesSearch;
    });
  }, [cycles, statusFilter, search, candidateMap]);

  const effectiveSelectedId = useMemo(() => {
    if (selectedId && filteredCycles.some((c) => c.id === selectedId)) {
      return selectedId;
    }
    if (queryCandidateId) {
      const matchInFiltered = filteredCycles.find((c) => c.candidateId === queryCandidateId);
      if (matchInFiltered) return matchInFiltered.id;
      const matchInAll = cycles.find((c) => c.candidateId === queryCandidateId);
      if (matchInAll && filteredCycles.some((c) => c.id === matchInAll.id)) {
        return matchInAll.id;
      }
    }
    return filteredCycles[0]?.id ?? null;
  }, [selectedId, filteredCycles, queryCandidateId, cycles]);

  const selectedCycle =
    filteredCycles.find((c) => c.id === effectiveSelectedId) ??
    (filteredCycles.length ? filteredCycles[0] : null);
  const selectedCandidate = selectedCycle ? candidateMap[selectedCycle.candidateId] : null;
  const selectedScore = selectedCycle ? scoreMap[selectedCycle.candidateId] : null;

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 2200);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const updateCycle = (cycleId: string, next: Partial<ClarificationCycle>) => {
    setCycles((prev) => (prev ?? []).map((c) => (c.id === cycleId ? { ...c, ...next } : c)));
  };

  const removeCycle = (cycleId: string) => {
    setCycles((prev) => {
      const next = (prev ?? []).filter((c) => c.id !== cycleId);
      if (selectedId === cycleId) {
        setSelectedId(next[0]?.id ?? null);
      }
      return next;
    });
  };

  const addQuestion = (cycleId: string, isStandard: boolean) => {
    const id = `q-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    updateCycle(cycleId, {
      questions: [
        ...(cycles.find((c) => c.id === cycleId)?.questions ?? []),
        {
          id,
          isStandard,
          text: isStandard
            ? "Add a standard question for this role."
            : "Add a personalised question for this candidate.",
        },
      ],
    });
  };

  const moveQuestion = (cycleId: string, questionId: string, direction: "up" | "down") => {
    const cycle = cycles.find((c) => c.id === cycleId);
    if (!cycle) return;
    const idx = cycle.questions.findIndex((q) => q.id === questionId);
    if (idx === -1) return;
    const target = direction === "up" ? idx - 1 : idx + 1;
    if (target < 0 || target >= cycle.questions.length) return;
    const next = [...cycle.questions];
    [next[idx], next[target]] = [next[target], next[idx]];
    updateCycle(cycleId, { questions: next });
  };

  const deleteQuestion = (cycleId: string, questionId: string) => {
    const cycle = cycles.find((c) => c.id === cycleId);
    if (!cycle) return;
    updateCycle(cycleId, {
      questions: cycle.questions.filter((q) => q.id !== questionId),
    });
  };

  const generateQuestionsWithAI = async (cycle: ClarificationCycle) => {
    const candidate = candidateMap[cycle.candidateId];
    if (!candidate) {
      setToast("Candidate not found for this cycle");
      return;
    }
    setIsGenerating(true);
    try {
      const res = await fetch("/api/ai/generate-questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidateId: candidate.id, jobId: candidate.jobId }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to generate questions");
      }
      const payload = await res.json();
      updateCycle(cycle.id, { questions: payload.questions ?? [] });
      setToast("AI questions generated");
    } catch (e) {
      console.error("Generate questions failed", e);
      setToast(e instanceof Error ? e.message : "Failed to generate questions");
    } finally {
      setIsGenerating(false);
    }
  };

  const generateEmailCopy = async (cycle: ClarificationCycle) => {
    const candidate = candidateMap[cycle.candidateId];
    if (!candidate) {
      setToast("Candidate not found for this cycle");
      return;
    }
    setIsGenerating(true);
    try {
      const res = await fetch("/api/ai/generate-clarification-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidateId: candidate.id,
          jobId: candidate.jobId,
          questions: cycle.questions,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to generate email");
      }
      const payload = await res.json();
      updateCycle(cycle.id, {
        subjectLine: payload.subjectLine,
        introText: payload.introText,
        outroText: payload.outroText,
      });
      setToast("Email copy generated");
    } catch (e) {
      console.error("Generate email failed", e);
      setToast(e instanceof Error ? e.message : "Failed to generate email");
    } finally {
      setIsGenerating(false);
    }
  };

  useEffect(() => {
    if (selectedCycle && selectedCandidate && !selectedCycle.subjectLine) {
      updateCycle(selectedCycle.id, {
        subjectLine: `Quick questions about your ${selectedCandidate.jobTitle} application`,
      });
    }
  }, [selectedCycle?.id, selectedCandidate?.jobTitle]);

  const onSaveDraft = async (cycle: ClarificationCycle) => {
    await fetch(`/api/clarifications/${cycle.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...cycle, status: "Draft" }),
    });
    updateCycle(cycle.id, { status: "Draft" });
    setToast("Draft saved ✅");
  };

  const onAdvance = async (cycle: ClarificationCycle) => {
    let nextStatus: ClarificationStatus = cycle.status;
    if (cycle.status === "Draft") nextStatus = "Sent";
    else if (cycle.status === "Scheduled") nextStatus = "Sent";
    else if (cycle.status === "Sent") nextStatus = "Responded";
    else if (cycle.status === "Responded") nextStatus = "UpdatedScores";
    await fetch(`/api/clarifications/${cycle.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...cycle, status: nextStatus }),
    });
    updateCycle(cycle.id, { status: nextStatus });
    const messages: Record<ClarificationStatus, string> = {
      Draft: "Saved as draft",
      Scheduled: "Scheduled",
      Sent: "Marked as sent. Email will be handled by the backend later.",
      Responded: "Marked as responded. Next step: re-score this candidate.",
      UpdatedScores: "Marked as updated",
    };
    setToast(messages[nextStatus] ?? "Updated");
  };

  const primaryLabel = (status: ClarificationStatus) => {
    if (status === "Draft") return "Send email";
    if (status === "Scheduled") return "Mark as sent";
    if (status === "Sent") return "Mark as responded";
    if (status === "Responded") return "Mark scores updated";
    return "Update";
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Clarification Q&A"
        subtitle="Review missing information and send friendly follow-ups."
      />

      {toast ? (
        <div className="rounded-xl border border-green-100 bg-green-50 px-4 py-2 text-sm text-green-700 shadow-sm">
          {toast}
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
        <div className="space-y-3">
          <Card className="space-y-3">
            <FilterPills
              label="Status"
              options={["All", ...statusFilters]}
              active={statusFilter}
              onSelect={(val) => setStatusFilter(val as ClarificationStatus | "All")}
            />
            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-800">
                Search candidates
              </label>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Name or job title"
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 shadow-inner shadow-slate-100 focus:border-blue-400 focus:outline-none"
              />
            </div>
          </Card>

          <Card className="p-2">
            <div className="max-h-[70vh] space-y-2 overflow-y-auto">
              {filteredCycles.map((cycle) => {
                const candidate = candidateMap[cycle.candidateId];
                const isSelected = selectedCycle?.id === cycle.id;
                return (
                  <button
                    key={cycle.id}
                    onClick={() => setSelectedId(cycle.id)}
                    className={`w-full rounded-xl border px-3 py-3 text-left transition ${
                      isSelected
                        ? "border-blue-200 bg-blue-50 text-gray-900"
                        : "border-transparent hover:bg-gray-50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-gray-900">
                          {candidate?.name ?? "Candidate"}
                        </p>
                        <p className="text-xs text-gray-500">{candidate?.jobTitle}</p>
                      </div>
                      <StatusBadge status={cycle.status} />
                    </div>
                    <p className="mt-2 line-clamp-2 text-xs text-gray-600">
                      {cycle.reasonSummary}
                    </p>
                    {cycle.status === "Responded" ? (
                      <span className="mt-2 inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700">
                        Awaiting score update
                      </span>
                    ) : null}
                  </button>
                );
              })}
              {filteredCycles.length === 0 ? (
                <p className="p-3 text-sm text-slate-500">
                  No items found. Adjust filters or reset search.
                </p>
              ) : null}
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          {selectedCycle && selectedCandidate ? (
            <>
              <ActionBar
                onSaveDraft={() => onSaveDraft(selectedCycle)}
                onAdvance={() => onAdvance(selectedCycle)}
                onRemove={() => removeCycle(selectedCycle.id)}
                primaryLabel={primaryLabel(selectedCycle.status)}
              />

              <Card className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-gray-900">Candidate overview</h3>
                  <span className="text-xs text-gray-500">For context only</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-gray-900">
                    {selectedCandidate.name} · {selectedCandidate.jobTitle} @ Startup
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <SourceTag source={selectedCandidate.source} />
                  {selectedScore ? (
                    <>
                      <span
                        className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${getScoreColor(
                          selectedScore.softScore,
                        )}`}
                      >
                        AI score · {selectedScore.softScore}
                      </span>
                      <HardStatusPill status={selectedScore.hardFilterStatus} />
                    </>
                  ) : null}
                </div>
                <p className="text-sm text-gray-700">{selectedCycle.reasonSummary}</p>
              </Card>

              <Card className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-gray-900">Questions to ask ✉️</h3>
                  <div className="flex items-center gap-2">
                    {isGenerating ? (
                      <span className="text-xs text-blue-700">✨ Generating personalised questions…</span>
                    ) : (
                      <span className="text-xs text-gray-500">Edit freely before sending</span>
                    )}
                    <SecondaryButton
                      onClick={() => generateQuestionsWithAI(selectedCycle)}
                      disabled={isGenerating}
                    >
                      Generate questions (AI)
                    </SecondaryButton>
                  </div>
                </div>
                <div className="space-y-3">
                  {selectedCycle.questions.map((question, index) => (
                    <QuestionRow
                      key={question.id}
                      index={index}
                      question={question}
                      onChange={(text) =>
                        updateCycle(selectedCycle.id, {
                          questions: selectedCycle.questions.map((q) =>
                            q.id === question.id ? { ...q, text } : q,
                          ),
                        })
                      }
                      onMoveUp={() => moveQuestion(selectedCycle.id, question.id, "up")}
                      onMoveDown={() => moveQuestion(selectedCycle.id, question.id, "down")}
                      onDelete={
                        question.isStandard
                          ? undefined
                          : () => deleteQuestion(selectedCycle.id, question.id)
                      }
                      disabled={isGenerating}
                    />
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  <SecondaryButton onClick={() => addQuestion(selectedCycle.id, false)}>
                    Add personalised question
                  </SecondaryButton>
                  <SecondaryButton onClick={() => addQuestion(selectedCycle.id, true)}>
                    Add standard question
                  </SecondaryButton>
                </div>
              </Card>

              <Card className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-gray-900">Email settings</h3>
                  <div className="flex items-center gap-2">
                    <SecondaryButton
                      onClick={() => generateEmailCopy(selectedCycle)}
                      disabled={isGenerating}
                    >
                      Generate email (AI)
                    </SecondaryButton>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-800">Subject line</label>
                  <input
                    value={selectedCycle.subjectLine}
                    onChange={(e) =>
                      updateCycle(selectedCycle.id, { subjectLine: e.target.value })
                    }
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 shadow-inner shadow-slate-100 focus:border-blue-400 focus:outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-800">Intro text</label>
                  <textarea
                    value={selectedCycle.introText}
                    onChange={(e) =>
                      updateCycle(selectedCycle.id, { introText: e.target.value })
                    }
                    rows={3}
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 shadow-inner shadow-slate-100 focus:border-blue-400 focus:outline-none"
                    placeholder="Hi {{name}}, thanks for applying to {{jobTitle}} at {{company}}…"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-800">Outro text</label>
                  <textarea
                    value={selectedCycle.outroText}
                    onChange={(e) =>
                      updateCycle(selectedCycle.id, { outroText: e.target.value })
                    }
                    rows={3}
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 shadow-inner shadow-slate-100 focus:border-blue-400 focus:outline-none"
                    placeholder="Thanks again, we'll review your answers and get back soon. – The Startup team"
                  />
                </div>
              </Card>

              <Card className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-gray-900">
                    Preview of what they’ll see 👀
                  </h3>
                  <span className="text-xs text-gray-500">Read-only preview</span>
                </div>
                  <div className="rounded-xl border border-gray-200 bg-white p-4">
                    <p className="text-xs text-gray-500">
                      To: {selectedCandidate.email ?? "candidate@example.com"}
                    </p>
                    <p className="text-xs text-gray-500">
                      Subject: {selectedCycle.subjectLine || "(no subject)"}
                  </p>
                  <div className="mt-3 space-y-3 text-sm text-gray-800">
                    <p>
                      Hi {selectedCandidate.name},
                    </p>
                    <p>{selectedCycle.introText || "We’d love a couple of quick clarifications."}</p>
                    <ol className="list-decimal space-y-2 pl-5">
                      {selectedCycle.questions.map((q) => (
                        <li key={q.id}>{q.text}</li>
                      ))}
                    </ol>
                    <p>{selectedCycle.outroText}</p>
                    <p>— Startup hiring team</p>
                  </div>
                  <div className="mt-4 flex justify-end">
                    <a
                      href={`mailto:${encodeURIComponent(
                        selectedCandidate.email ?? "",
                      )}?subject=${encodeURIComponent(
                        selectedCycle.subjectLine || "",
                      )}&body=${encodeURIComponent(
                        `Hi ${selectedCandidate.name},\n\n${selectedCycle.introText}\n\n${selectedCycle.questions
                          .map((q, idx) => `${idx + 1}. ${q.text}`)
                          .join("\n")}\n\n${selectedCycle.outroText}\n\n— Startup hiring team`,
                      )}`}
                      className="inline-flex items-center rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700"
                    >
                      Open in email client
                    </a>
                  </div>
                </div>
                <p className="text-xs text-gray-500">
                  Sending still uses your email client. Open the draft and send from your connected account.
                </p>
              </Card>

              <ActionBar
                onSaveDraft={() => onSaveDraft(selectedCycle)}
                onAdvance={() => onAdvance(selectedCycle)}
                onRemove={() => removeCycle(selectedCycle.id)}
                primaryLabel={primaryLabel(selectedCycle.status)}
              />
            </>
          ) : (
            <Card className="p-5 text-sm text-slate-600">
              Select a candidate who needs clarification to begin.
            </Card>
          )}
        </div>
      </div>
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
    <div className="flex flex-wrap items-center gap-2">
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

function StatusBadge({ status }: { status: ClarificationStatus }) {
  const map: Record<ClarificationStatus, string> = {
    Draft: "bg-slate-100 text-slate-700",
    Scheduled: "bg-purple-50 text-purple-700",
    Sent: "bg-amber-50 text-amber-700",
    Responded: "bg-emerald-50 text-emerald-700",
    UpdatedScores: "bg-blue-50 text-blue-700",
  };
  return (
    <span className={`rounded-full px-3 py-1 text-[11px] font-semibold ${map[status]}`}>
      {status}
    </span>
  );
}

function QuestionRow({
  question,
  index,
  onChange,
  onMoveUp,
  onMoveDown,
  onDelete,
  disabled,
}: {
  question: ClarificationQuestion;
  index: number;
  onChange: (text: string) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDelete?: () => void;
  disabled?: boolean;
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-gray-700">
            {question.isStandard ? "Standard question" : "Personalised question"}
          </span>
          <span className="text-[11px] text-gray-500">#{index + 1}</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={onMoveUp}
            disabled={disabled}
            className="rounded-full px-2 py-1 text-xs font-semibold text-gray-600 hover:bg-gray-100"
          >
            ↑
          </button>
          <button
            onClick={onMoveDown}
            disabled={disabled}
            className="rounded-full px-2 py-1 text-xs font-semibold text-gray-600 hover:bg-gray-100"
          >
            ↓
          </button>
          {onDelete ? (
            <button
              onClick={onDelete}
              disabled={disabled}
              className="rounded-full px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
            >
              ✕
            </button>
          ) : null}
        </div>
      </div>
      <textarea
        value={question.text}
        onChange={(e) => onChange(e.target.value)}
        rows={2}
        disabled={disabled}
        className="mt-2 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 shadow-inner shadow-slate-100 focus:border-blue-400 focus:outline-none"
      />
    </div>
  );
}

function ActionBar({
  onSaveDraft,
  onAdvance,
  onRemove,
  primaryLabel,
}: {
  onSaveDraft: () => void;
  onAdvance: () => void;
  onRemove: () => void;
  primaryLabel: string;
}) {
  return (
    <Card className="flex flex-wrap items-center justify-end gap-2">
      <button
        onClick={onRemove}
        className="rounded-lg px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
      >
        Remove from clarification
      </button>
      <SecondaryButton onClick={onSaveDraft}>Save as draft</SecondaryButton>
      <PrimaryButton onClick={onAdvance}>{primaryLabel}</PrimaryButton>
    </Card>
  );
}
