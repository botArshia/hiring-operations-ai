"use client";

/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { PrimaryButton, SecondaryButton } from "@/components/ui/button";
import { useFetch } from "@/lib/hooks/useFetch";

type TabKey = "workspace" | "emails" | "automation" | "integrations";

type EmailTemplateKey =
  | "clarification"
  | "rejectionCv"
  | "rejectionInterview"
  | "reminder";

const leftNav: { key: TabKey; name: string; description: string }[] = [
  { key: "workspace", name: "Workspace defaults", description: "How HR for HR behaves for Startup by default." },
  { key: "emails", name: "Emails & wording", description: "Clarification, rejection, and outreach copy." },
  { key: "automation", name: "Automation rules", description: "When we auto-send emails and require reasons." },
  { key: "integrations", name: "Integrations & exports", description: "How we move data into Notion or ATS tools." },
];

const emailTemplatesDefaults: Record<
  EmailTemplateKey,
  { name: string; category: "Clarification" | "Rejection" | "Reminder"; subject: string; body: string }
> = {
  clarification: {
    name: "Clarification follow-up",
    category: "Clarification",
    subject: "Quick clarifications about your application to {{jobTitle}} at {{company}}",
    body:
      "Hi {{name}},\n\nThanks for applying to {{company}}. Before we move ahead for the {{jobTitle}} role, could you share a few quick details?\n\n{{clarificationLink}}\n\nWe appreciate the time you're putting in. If you have questions, reply here and we'll respond soon.\n\n— {{hiringManagerName}} on behalf of the Startup team",
  },
  rejectionCv: {
    name: "Rejection – CV stage",
    category: "Rejection",
    subject: "Your application to {{company}}",
    body:
      "Hi {{name}},\n\nThank you for applying to {{company}} for the {{jobTitle}} role. We reviewed your profile carefully but won’t be moving forward at this time.\n\nWe appreciate your interest and the effort you put into your application.\n\n— Talent team at {{company}}",
  },
  rejectionInterview: {
    name: "Rejection – after interview",
    category: "Rejection",
    subject: "Update on your interviews with {{company}}",
    body:
      "Hi {{name}},\n\nThank you for speaking with us about the {{jobTitle}} role. After reviewing feedback from the team, we won’t be moving ahead to the next stage.\n\nWe’re grateful for your time and wish you the best in your search.\n\n— Talent team at {{company}}",
  },
  reminder: {
    name: "Reminder – unanswered clarification",
    category: "Reminder",
    subject: "Gentle reminder: quick clarifications for {{jobTitle}} at {{company}}",
    body:
      "Hi {{name}},\n\nJust checking in on the clarifications we sent for the {{jobTitle}} role at {{company}}. If you have a minute, please share your answers so we can keep things moving.\n\n{{clarificationLink}}\n\nThanks for your time!\n\n— Startup hiring team",
  },
};

const automationDefaults = {
  autoClarification: true,
  maxQuestions: 4,
  reminderDays: 3,
  autoRejectOnFilled: false,
  rejectionAudience: "cvOnly" as "cvOnly" | "allNotShortlisted",
  requireReasons: true,
  highlightDisagreement: true,
};

const workspaceDefaults = {
  orgName: "Startup",
  timezone: "Asia/Kolkata",
  location: "Bangalore, India",
  strongAbove: 80,
  borderlineFrom: 60,
  borderlineTo: 79,
  showBands: true,
  allowBorderline: true,
  borderlineWindow: 0.5,
};

const integrationsDefaults = {
  showDebugTools: false,
};

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<TabKey>("workspace");

  const [workspaceState, setWorkspaceState] = useState({ ...workspaceDefaults });
  const [workspaceSaved, setWorkspaceSaved] = useState<string | null>(null);

  const { data: fetchedTemplates } = useFetch("/api/settings/templates", {
    transform: (list) => list as { key: string; name: string; subject: string; body: string }[],
  });
  const [templates, setTemplates] = useState({ ...emailTemplatesDefaults });
  const [selectedTemplate, setSelectedTemplate] = useState<EmailTemplateKey>("clarification");
  const [templateSaved, setTemplateSaved] = useState<string | null>(null);

  const [automationState, setAutomationState] = useState({ ...automationDefaults });
  const [automationSaved, setAutomationSaved] = useState<string | null>(null);

  const [integrationsState, setIntegrationsState] = useState({ ...integrationsDefaults });
  const [integrationsSaved, setIntegrationsSaved] = useState<string | null>(null);

  // Keep debug toggle in sync with the debug panel (localStorage flag)
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (integrationsState.showDebugTools) {
      localStorage.setItem("ema-debug-tools", "true");
    } else {
      localStorage.removeItem("ema-debug-tools");
    }
  }, [integrationsState.showDebugTools]);

  // Hydrate workspace settings
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const res = await fetch("/api/settings/workspace");
        if (!res.ok) return;
        const data = await res.json();
        setWorkspaceState({
          orgName: data.orgName ?? workspaceDefaults.orgName,
          timezone: data.defaultTimezone ?? workspaceDefaults.timezone,
          location: data.defaultPrimaryLocation ?? workspaceDefaults.location,
          strongAbove: data.strongThreshold ?? workspaceDefaults.strongAbove,
          borderlineFrom: data.borderlineFrom ?? workspaceDefaults.borderlineFrom,
          borderlineTo: data.borderlineTo ?? workspaceDefaults.borderlineTo,
          showBands: true,
          allowBorderline: data.allowBorderlineYoE ?? workspaceDefaults.allowBorderline,
          borderlineWindow: data.borderlineYoEWindow ?? workspaceDefaults.borderlineWindow,
        });
        setAutomationState({
          autoClarification: data.autoQueueClarifications ?? automationDefaults.autoClarification,
          maxQuestions: data.maxClarificationQuestions ?? automationDefaults.maxQuestions,
          reminderDays: data.clarificationReminderDays ?? automationDefaults.reminderDays,
          autoRejectOnFilled: data.autoSendRejectionOnFilled ?? automationDefaults.autoRejectOnFilled,
          rejectionAudience:
            data.rejectionScope === "all_applicants" ? "allNotShortlisted" : "cvOnly",
          requireReasons: data.requireDecisionReason ?? automationDefaults.requireReasons,
          highlightDisagreement: data.highlightDisagreements ?? automationDefaults.highlightDisagreement,
        });
        setIntegrationsState({
          showDebugTools: data.showDebugTools ?? integrationsDefaults.showDebugTools,
        });
        if (data.showDebugTools && typeof window !== "undefined") {
          localStorage.setItem("ema-debug-tools", "true");
        }
      } catch (e) {
        console.error("Failed to load workspace settings", e);
      }
    };
    loadSettings();
  }, []);

  // Hydrate templates from API if present
  useEffect(() => {
    if (!fetchedTemplates) return;
    setTemplates((prev) => {
      const next = { ...prev };
      fetchedTemplates.forEach((tpl) => {
        const keyMap: Record<string, EmailTemplateKey> = {
          clarification_followup: "clarification",
          rejection_cv: "rejectionCv",
          rejection_interview: "rejectionInterview",
          reminder_clarification: "reminder",
        };
        const mappedKey = keyMap[tpl.key];
        if (mappedKey) {
          next[mappedKey] = { ...next[mappedKey], name: tpl.name, subject: tpl.subject, body: tpl.body };
        }
      });
      return next;
    });
  }, [fetchedTemplates]);

  const activeTemplate = templates[selectedTemplate];

  const handleWorkspaceSave = () => {
    fetch("/api/settings/workspace", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orgName: workspaceState.orgName,
        defaultTimezone: workspaceState.timezone,
        defaultPrimaryLocation: workspaceState.location,
        strongThreshold: workspaceState.strongAbove,
        borderlineFrom: workspaceState.borderlineFrom,
        borderlineTo: workspaceState.borderlineTo,
        allowBorderlineYoE: workspaceState.allowBorderline,
        borderlineYoEWindow: workspaceState.borderlineWindow,
        autoQueueClarifications: automationState.autoClarification,
        maxClarificationQuestions: automationState.maxQuestions,
        clarificationReminderDays: automationState.reminderDays,
        autoSendRejectionOnFilled: automationState.autoRejectOnFilled,
        rejectionScope: automationState.rejectionAudience === "allNotShortlisted" ? "all_applicants" : "cv_stage",
        requireDecisionReason: automationState.requireReasons,
        highlightDisagreements: automationState.highlightDisagreement,
        showDebugTools: integrationsState.showDebugTools,
      }),
    })
      .then(() => {
        setWorkspaceSaved("Workspace defaults saved for Startup.");
        setTimeout(() => setWorkspaceSaved(null), 2200);
      })
      .catch((e) => {
        console.error("Save workspace failed", e);
        setWorkspaceSaved("Save failed");
      });
  };

  const handleTemplateSave = () => {
    const keyMap: Record<EmailTemplateKey, string> = {
      clarification: "clarification_followup",
      rejectionCv: "rejection_cv",
      rejectionInterview: "rejection_interview",
      reminder: "reminder_clarification",
    };
    const apiKey = keyMap[selectedTemplate];
    fetch(`/api/settings/templates/${apiKey}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: activeTemplate.name,
        subject: activeTemplate.subject,
        body: activeTemplate.body,
      }),
    })
      .then(() => {
        setTemplateSaved(`${activeTemplate.name} saved.`);
        setTimeout(() => setTemplateSaved(null), 2200);
      })
      .catch((e) => {
        console.error("Save template failed", e);
        setTemplateSaved("Save failed");
      });
  };

  const handleAutomationSave = () => {
    handleWorkspaceSave();
    setAutomationSaved("Automation rules saved.");
    setTimeout(() => setAutomationSaved(null), 2200);
  };

  const handleIntegrationsSave = () => {
    handleWorkspaceSave();
    setIntegrationsSaved("Preferences saved.");
    setTimeout(() => setIntegrationsSaved(null), 2200);
  };

  const renderPreview = (subject: string, body: string) => {
    const replacements: Record<string, string> = {
      "{{name}}": "Ananya",
      "{{jobTitle}}": "Backend Engineer",
      "{{company}}": "Startup",
      "{{clarificationLink}}": "https://ema.example.com/clarifications/123",
      "{{hiringManagerName}}": "Aarav (Hiring manager)",
    };

    const replaceTokens = (text: string) =>
      Object.entries(replacements).reduce(
        (acc, [token, value]) => acc.split(token).join(value),
        text,
      );

    return {
      subject: replaceTokens(subject),
      body: replaceTokens(body),
    };
  };

  const preview = useMemo(
    () => renderPreview(activeTemplate.subject, activeTemplate.body),
    [activeTemplate.subject, activeTemplate.body],
  );

  const downloadSampleCsv = () => {
    const rows = [
      [
        "Candidate Name",
        "Job Title",
        "Status",
        "AI Score",
        "Hard Filter Status",
        "Source",
        "Email",
        "Location",
        "Current Title",
        "Current Company",
        "Explicit Skills",
        "Inferred Skills",
        "Candidate Link",
      ],
      [
        "Ananya Rao",
        "Backend Engineer",
        "Shortlisted",
        "84",
        "PASS",
        "Referral",
        "ananya@example.com",
        "Bangalore, India",
        "SDE II",
        "FinTech Co",
        "Java, Spring Boot, Postgres",
        "Distributed systems, Design reviews",
        "/candidates/123",
      ],
    ]
      .map((row) => row.join(","))
      .join("\n");

    const blob = new Blob([rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "ema-shortlist-schema.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" subtitle="Internal controls for the Startup HR team." />

      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-6 pb-10 pt-6 md:grid-cols-[280px_1fr]">
        <Card className="p-4">
          <div className="space-y-2">
            {leftNav.map((item) => {
              const isActive = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  onClick={() => setActiveTab(item.key)}
                  className={`w-full rounded-xl px-4 py-3 text-left transition ${
                    isActive
                      ? "border border-blue-100 bg-blue-50 text-blue-800 shadow-sm"
                      : "hover:bg-gray-50"
                  }`}
                >
                  <p className="text-sm font-semibold">{item.name}</p>
                  <p className="text-xs text-gray-500">{item.description}</p>
                </button>
              );
            })}
          </div>
        </Card>

        <div className="space-y-5">
          {activeTab === "workspace" ? (
            <Card className="space-y-5">
              <div>
                <h3 className="text-[18px] font-semibold text-gray-900">Workspace defaults</h3>
                <p className="text-sm text-gray-600">
                  Scoring bands, filters, and general behaviour for the Startup team.
                </p>
              </div>

              <div className="space-y-4">
                <Section title="Basic info">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Organisation name">
                      <input
                        value={workspaceState.orgName}
                        disabled
                        className="w-full cursor-not-allowed rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-700"
                      />
                    </Field>
                    <Field label="Default timezone">
                      <select
                        value={workspaceState.timezone}
                        onChange={(e) =>
                          setWorkspaceState((prev) => ({ ...prev, timezone: e.target.value }))
                        }
                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 shadow-inner shadow-slate-100 focus:border-blue-400 focus:outline-none"
                      >
                        <option value="Asia/Kolkata">India (IST)</option>
                        <option value="America/New_York">US Eastern</option>
                        <option value="Europe/London">UK</option>
                        <option value="Asia/Singapore">Singapore</option>
                        <option value="UTC">UTC</option>
                      </select>
                    </Field>
                  </div>
                  <Field
                    label="Default primary location"
                    helper="Used to suggest relocation questions and location filters."
                  >
                    <input
                      value={workspaceState.location}
                      placeholder="Bangalore, India"
                      onChange={(e) =>
                        setWorkspaceState((prev) => ({ ...prev, location: e.target.value }))
                      }
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 shadow-inner shadow-slate-100 focus:border-blue-400 focus:outline-none"
                    />
                  </Field>
                </Section>

                <Section title="Scoring defaults">
                  <div className="space-y-3">
                    <Field label="Strong candidates above">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={workspaceState.strongAbove}
                        onChange={(e) =>
                          setWorkspaceState((prev) => ({
                            ...prev,
                            strongAbove: Number(e.target.value),
                          }))
                        }
                        className="w-full max-w-[180px] rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 shadow-inner shadow-slate-100 focus:border-blue-400 focus:outline-none"
                      />
                    </Field>
                    <div className="grid max-w-lg grid-cols-[repeat(auto-fit,minmax(140px,1fr))] gap-3">
                      <Field label="Borderline from">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={workspaceState.borderlineFrom}
                          onChange={(e) =>
                            setWorkspaceState((prev) => ({
                              ...prev,
                              borderlineFrom: Number(e.target.value),
                            }))
                          }
                          className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 shadow-inner shadow-slate-100 focus:border-blue-400 focus:outline-none"
                        />
                      </Field>
                      <Field label="to">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={workspaceState.borderlineTo}
                          onChange={(e) =>
                            setWorkspaceState((prev) => ({
                              ...prev,
                              borderlineTo: Number(e.target.value),
                            }))
                          }
                          className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 shadow-inner shadow-slate-100 focus:border-blue-400 focus:outline-none"
                        />
                      </Field>
                    </div>
                    <Toggle
                      label="Show score bands to HR (Strong / Solid / Borderline / Risky)"
                      helper="If off, we only show numeric scores."
                      checked={workspaceState.showBands}
                      onChange={(checked) =>
                        setWorkspaceState((prev) => ({ ...prev, showBands: checked }))
                      }
                    />
                  </div>
                </Section>

                <Section title="Hard filters">
                  <div className="space-y-3">
                    <Toggle
                      label="Allow borderline candidates just below required experience"
                      helper="When on, candidates up to X years below the minimum experience will appear with a warning instead of being auto-hidden."
                      checked={workspaceState.allowBorderline}
                      onChange={(checked) =>
                        setWorkspaceState((prev) => ({ ...prev, allowBorderline: checked }))
                      }
                    />
                    <Field label="Borderline experience window (years)">
                      <input
                        type="number"
                        min={0}
                        step={0.1}
                        value={workspaceState.borderlineWindow}
                        onChange={(e) =>
                          setWorkspaceState((prev) => ({
                            ...prev,
                            borderlineWindow: Number(e.target.value),
                          }))
                        }
                        className="w-full max-w-[200px] rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 shadow-inner shadow-slate-100 focus:border-blue-400 focus:outline-none"
                      />
                    </Field>
                  </div>
                </Section>
              </div>

              {workspaceSaved ? (
                <SavedBanner message={workspaceSaved} />
              ) : null}

              <div className="flex justify-end gap-3 pt-2">
                <SecondaryButton onClick={() => setWorkspaceState({ ...workspaceDefaults })}>
                  Reset to defaults
                </SecondaryButton>
                <PrimaryButton onClick={handleWorkspaceSave}>Save workspace defaults</PrimaryButton>
              </div>
            </Card>
          ) : null}

          {activeTab === "emails" ? (
            <>
              <Card className="space-y-4">
                <div>
                  <h3 className="text-[18px] font-semibold text-gray-900">Email templates</h3>
                  <p className="text-sm text-gray-600">
                    Clarification, rejection, and reminder copy used by the Startup HR team.
                  </p>
                </div>
                <div className="divide-y divide-gray-100 rounded-xl border border-gray-200">
                  {(
                    [
                      { key: "clarification", badge: "Clarification" },
                      { key: "rejectionCv", badge: "Rejection" },
                      { key: "rejectionInterview", badge: "Rejection" },
                      { key: "reminder", badge: "Reminder" },
                    ] as const
                  ).map((item) => {
                    const template = templates[item.key];
                    const isActive = selectedTemplate === item.key;
                    return (
                      <button
                        key={item.key}
                        onClick={() => setSelectedTemplate(item.key)}
                        className={`flex w-full items-center justify-between px-4 py-3 text-left transition ${
                          isActive ? "bg-blue-50" : "hover:bg-gray-50"
                        }`}
                      >
                        <div>
                          <p className="text-sm font-semibold text-gray-900">{template.name}</p>
                          <p className="text-xs text-gray-500">{template.subject}</p>
                        </div>
                        <span
                          className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                            template.category === "Clarification"
                              ? "bg-blue-50 text-blue-700"
                              : template.category === "Rejection"
                              ? "bg-gray-100 text-gray-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {template.category}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </Card>

              <Card className="space-y-4">
                <div>
                  <h3 className="text-[18px] font-semibold text-gray-900">{activeTemplate.name}</h3>
                  <p className="text-sm text-gray-600">
                    Save wording for internal use — tokens render per-candidate.
                  </p>
                </div>
                <Field label="Subject line">
                  <input
                    value={activeTemplate.subject}
                    onChange={(e) =>
                      setTemplates((prev) => ({
                        ...prev,
                        [selectedTemplate]: { ...prev[selectedTemplate], subject: e.target.value },
                      }))
                    }
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 shadow-inner shadow-slate-100 focus:border-blue-400 focus:outline-none"
                  />
                </Field>
                <Field
                  label="Email body"
                  helper="Available tokens: {{name}}, {{jobTitle}}, {{company}}, {{clarificationLink}}, {{hiringManagerName}}."
                >
                  <textarea
                    value={activeTemplate.body}
                    onChange={(e) =>
                      setTemplates((prev) => ({
                        ...prev,
                        [selectedTemplate]: { ...prev[selectedTemplate], body: e.target.value },
                      }))
                    }
                    rows={8}
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 shadow-inner shadow-slate-100 focus:border-blue-400 focus:outline-none"
                  />
                </Field>

                <Card className="space-y-2 border border-dashed border-gray-200 bg-slate-50">
                  <div>
                    <p className="text-sm font-semibold text-gray-900">Preview</p>
                    <p className="text-xs text-gray-500">Rendered with sample values.</p>
                  </div>
                  <div className="space-y-1 text-sm text-gray-800">
                    <p>To: ananya@example.com</p>
                    <p>Subject: {preview.subject}</p>
                    <div className="rounded-lg border border-gray-200 bg-white p-3 text-sm leading-relaxed">
                      {preview.body.split("\n").map((line, idx) => (
                        <p key={idx} className="whitespace-pre-wrap">
                          {line}
                        </p>
                      ))}
                    </div>
                  </div>
                </Card>

                {templateSaved ? <SavedBanner message={templateSaved} /> : null}

                <div className="flex justify-end gap-3 pt-1">
                  <SecondaryButton
                    onClick={() =>
                      setTemplates((prev) => ({
                        ...prev,
                        [selectedTemplate]: { ...emailTemplatesDefaults[selectedTemplate] },
                      }))
                    }
                  >
                    Restore Startup default
                  </SecondaryButton>
                  <PrimaryButton onClick={handleTemplateSave}>Save template</PrimaryButton>
                </div>
              </Card>
            </>
          ) : null}

          {activeTab === "automation" ? (
            <Card className="space-y-5">
              <div>
                <h3 className="text-[18px] font-semibold text-gray-900">Automation rules</h3>
                <p className="text-sm text-gray-600">
                  Internal policies for when we auto-send emails and require reasoning.
                </p>
              </div>

              <Section title="Clarification emails">
                <Toggle
                  label="Auto-queue clarification emails when AI marks ‘Needs clarification’"
                  helper="When on, candidates will appear in Clarification Q&A with AI-generated questions pre-filled."
                  checked={automationState.autoClarification}
                  onChange={(checked) =>
                    setAutomationState((prev) => ({ ...prev, autoClarification: checked }))
                  }
                />
                <div className="grid max-w-xl gap-3 sm:grid-cols-2">
                  <Field label="Max clarification questions per email">
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={automationState.maxQuestions}
                      onChange={(e) =>
                        setAutomationState((prev) => ({
                          ...prev,
                          maxQuestions: Number(e.target.value),
                        }))
                      }
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 shadow-inner shadow-slate-100 focus:border-blue-400 focus:outline-none"
                    />
                  </Field>
                  <Field label="Reminder after (days) if no reply">
                    <select
                      value={automationState.reminderDays}
                      onChange={(e) =>
                        setAutomationState((prev) => ({
                          ...prev,
                          reminderDays: Number(e.target.value),
                        }))
                      }
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 shadow-inner shadow-slate-100 focus:border-blue-400 focus:outline-none"
                    >
                      {[2, 3, 5, 7].map((day) => (
                        <option key={day} value={day}>
                          {day} days
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>
              </Section>

              <Section title="Rejections">
                <Toggle
                  label="Auto-send rejection email when a role is marked ‘Filled’"
                  checked={automationState.autoRejectOnFilled}
                  onChange={(checked) =>
                    setAutomationState((prev) => ({ ...prev, autoRejectOnFilled: checked }))
                  }
                />
                <div className="space-y-2 rounded-lg border border-gray-200 bg-white p-3">
                  {[
                    { key: "cvOnly", label: "Send only to candidates who reached CV review stage" },
                    { key: "allNotShortlisted", label: "Send to all applicants who were not shortlisted" },
                  ].map((option) => (
                    <label key={option.key} className="flex items-start gap-2 text-sm text-gray-800">
                      <input
                        type="radio"
                        name="rejectionAudience"
                        checked={automationState.rejectionAudience === option.key}
                        onChange={() =>
                          setAutomationState((prev) => ({
                            ...prev,
                            rejectionAudience: option.key as typeof automationState.rejectionAudience,
                          }))
                        }
                        className="mt-0.5"
                      />
                      <span>{option.label}</span>
                    </label>
                  ))}
                </div>
              </Section>

              <Section title="Analytics & logging">
                <Toggle
                  label="Require a reason for every shortlist/reject decision"
                  helper="These reasons feed into Analytics and help us tune AI triage."
                  checked={automationState.requireReasons}
                  onChange={(checked) =>
                    setAutomationState((prev) => ({ ...prev, requireReasons: checked }))
                  }
                />
                <Toggle
                  label="Highlight high AI vs human disagreement jobs in Analytics"
                  checked={automationState.highlightDisagreement}
                  onChange={(checked) =>
                    setAutomationState((prev) => ({ ...prev, highlightDisagreement: checked }))
                  }
                />
              </Section>

              {automationSaved ? <SavedBanner message={automationSaved} /> : null}

              <div className="flex justify-end gap-3 pt-2">
                <SecondaryButton onClick={() => setAutomationState({ ...automationDefaults })}>
                  Reset to defaults
                </SecondaryButton>
                <PrimaryButton onClick={handleAutomationSave}>Save automation rules</PrimaryButton>
              </div>
            </Card>
          ) : null}

          {activeTab === "integrations" ? (
            <Card className="space-y-5">
              <div>
                <h3 className="text-[18px] font-semibold text-gray-900">Integrations & exports</h3>
                <p className="text-sm text-gray-600">
                  How we move data into Notion or ATS tools for the Startup HR team.
                </p>
              </div>

              <Section title="What works today">
                <p className="text-sm text-gray-700">
                  Right now, HR for HR supports exporting shortlisted candidates as CSV for manual
                  import into Notion or an ATS.
                </p>
                <SecondaryButton onClick={downloadSampleCsv}>Download sample CSV schema</SecondaryButton>
                <ul className="list-disc space-y-1 pl-5 text-sm text-gray-700">
                  <li>Export shortlist CSV from the Candidates page.</li>
                  <li>Import CSV into Notion as a database.</li>
                  <li>Share candidate links internally.</li>
                </ul>
              </Section>

              <Section title="Planned integrations (internal roadmap)">
                <div className="overflow-hidden rounded-xl border border-gray-200">
                  {[
                    { name: "Notion", status: "Manual via CSV", note: "Database import today." },
                    { name: "Greenhouse", status: "Planned", note: "Sync shortlist + status (planned)." },
                    { name: "Lever", status: "Planned", note: "Sync shortlist + status (planned)." },
                    { name: "Google Calendar", status: "Planned", note: "Interview scheduling hooks." },
                    { name: "HRIS (Rippling/Deel)", status: "On roadmap", note: "Hires + onboarding signals." },
                  ].map((integration, idx) => (
                    <div
                      key={integration.name}
                      className={`flex items-center justify-between gap-3 px-4 py-3 ${idx !== 0 ? "border-t border-gray-100" : ""}`}
                    >
                      <div>
                        <p className="text-sm font-semibold text-gray-900">{integration.name}</p>
                        <p className="text-xs text-gray-500">{integration.note}</p>
                      </div>
                      <span
                        className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                          integration.status.includes("Manual")
                            ? "bg-blue-50 text-blue-700"
                            : integration.status === "Planned"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {integration.status}
                      </span>
                    </div>
                  ))}
                </div>
              </Section>

              <Section title="Developer tools (internal)">
                <Toggle
                  label="Show developer debug tools"
                  helper="When on, we display AI debug panels and extra logs for internal testing."
                  checked={integrationsState.showDebugTools}
                  onChange={(checked) =>
                    setIntegrationsState((prev) => ({ ...prev, showDebugTools: checked }))
                  }
                />
              </Section>

              {integrationsSaved ? <SavedBanner message={integrationsSaved} /> : null}

              <div className="flex justify-end gap-3 pt-2">
                <SecondaryButton onClick={() => setIntegrationsState({ ...integrationsDefaults })}>
                  Reset to defaults
                </SecondaryButton>
                <PrimaryButton onClick={handleIntegrationsSave}>Save preferences</PrimaryButton>
              </div>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-3 rounded-2xl border border-gray-100 bg-white p-4">
      <h4 className="text-sm font-semibold text-gray-900">{title}</h4>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

function Field({
  label,
  helper,
  children,
}: {
  label: string;
  helper?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1">
      <label className="text-sm font-semibold text-gray-900">{label}</label>
      {children}
      {helper ? <p className="text-xs text-gray-500">{helper}</p> : null}
    </div>
  );
}

function Toggle({
  label,
  helper,
  checked,
  onChange,
}: {
  label: string;
  helper?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-xl border border-gray-200 bg-slate-50 px-3 py-3">
      <div className="space-y-1">
        <p className="text-sm font-semibold text-gray-900">{label}</p>
        {helper ? <p className="text-xs text-gray-500">{helper}</p> : null}
      </div>
      <label className="relative inline-flex cursor-pointer items-center">
        <input
          type="checkbox"
          className="sr-only"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span
          className={`h-6 w-11 rounded-full transition ${checked ? "bg-blue-600" : "bg-gray-200"}`}
        >
          <span
            className={`absolute left-1 top-1 h-4 w-4 rounded-full bg-white shadow transition ${
              checked ? "translate-x-5" : ""
            }`}
          />
        </span>
      </label>
    </div>
  );
}

function SavedBanner({ message }: { message: string }) {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-green-100 bg-green-50 px-4 py-2 text-sm text-green-800 shadow-sm">
      {message}
    </div>
  );
}
