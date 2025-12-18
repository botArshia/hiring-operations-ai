import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  // Create default settings if they don't exist
  const settings = await prisma.workspaceSettings.upsert({
    where: { id: 1 },
    create: { id: 1 },
    update: {},
  });
  return NextResponse.json(settings);
}

export async function PUT(req: Request) {
  const data = await req.json();
  const settings = await prisma.workspaceSettings.upsert({
    where: { id: 1 },
    create: {
      id: 1,
      orgName: data.orgName,
      defaultTimezone: data.defaultTimezone,
      defaultPrimaryLocation: data.defaultPrimaryLocation,
      strongThreshold: data.strongThreshold,
      borderlineFrom: data.borderlineFrom,
      borderlineTo: data.borderlineTo,
      allowBorderlineYoE: data.allowBorderlineYoE,
      borderlineYoEWindow: data.borderlineYoEWindow,
      autoQueueClarifications: data.autoQueueClarifications,
      maxClarificationQuestions: data.maxClarificationQuestions,
      clarificationReminderDays: data.clarificationReminderDays,
      autoSendRejectionOnFilled: data.autoSendRejectionOnFilled,
      rejectionScope: data.rejectionScope,
      requireDecisionReason: data.requireDecisionReason,
      highlightDisagreements: data.highlightDisagreements,
      showDebugTools: data.showDebugTools,
    },
    update: {
      orgName: data.orgName,
      defaultTimezone: data.defaultTimezone,
      defaultPrimaryLocation: data.defaultPrimaryLocation,
      strongThreshold: data.strongThreshold,
      borderlineFrom: data.borderlineFrom,
      borderlineTo: data.borderlineTo,
      allowBorderlineYoE: data.allowBorderlineYoE,
      borderlineYoEWindow: data.borderlineYoEWindow,
      autoQueueClarifications: data.autoQueueClarifications,
      maxClarificationQuestions: data.maxClarificationQuestions,
      clarificationReminderDays: data.clarificationReminderDays,
      autoSendRejectionOnFilled: data.autoSendRejectionOnFilled,
      rejectionScope: data.rejectionScope,
      requireDecisionReason: data.requireDecisionReason,
      highlightDisagreements: data.highlightDisagreements,
      showDebugTools: data.showDebugTools,
    },
  });
  return NextResponse.json(settings);
}
