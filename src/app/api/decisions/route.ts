import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { generateClarificationQuestionsWithAI } from "@/lib/clarification-ai";

export async function GET() {
  const decisions = await prisma.decision.findMany({
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(decisions);
}

export async function POST(req: Request) {
  const data = await req.json();
  const [candidate, job, settings] = await Promise.all([
    prisma.candidate.findUnique({ where: { id: data.candidateId } }),
    prisma.job.findUnique({ where: { id: data.jobId } }),
    prisma.workspaceSettings.findFirst(),
  ]);

  const decision = await prisma.decision.create({
    data: {
      candidateId: data.candidateId,
      jobId: data.jobId,
      action: data.action,
      reasonCode: data.reasonCode ?? "UNSPECIFIED",
      reasonText: data.reasonText ?? null,
      userId: data.userId ?? null,
    },
  });
  if (data.status) {
    await prisma.candidate.update({
      where: { id: data.candidateId },
      data: { status: data.status },
    });
  }

  // Auto-create clarification cycle when action is NEEDS_CLARIFICATION
  if (data.action === "NEEDS_CLARIFICATION") {
    const existingCycle = await prisma.clarificationCycle.findFirst({
      where: {
        candidateId: data.candidateId,
        status: { in: ["Draft", "Scheduled", "Sent"] },
      },
    });

    if (!existingCycle && candidate && job) {
      const maxQuestions = settings?.maxClarificationQuestions || 4;
      const questions = await generateClarificationQuestionsWithAI(candidate, job, maxQuestions);

      await prisma.clarificationCycle.create({
        data: {
          candidateId: data.candidateId,
          status: "Draft",
          subjectLine: `Quick questions about your ${job?.title || "application"}`,
          introText: `Hi, thanks for applying to ${job?.title || "this position"}. We'd love to learn a bit more about your background to help us make the best decision.`,
          outroText: `Thanks for taking the time to respond. We'll review your answers and get back to you soon.`,
          reasonSummary: data.reasonText || "Additional information needed to make a decision.",
          channel: "Email",
          questions,
          createdById: data.userId ?? null,
        },
      });
    }
  }

  return NextResponse.json(decision, { status: 201 });
}
