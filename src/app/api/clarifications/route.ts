import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const candidateId = searchParams.get("candidateId") ?? undefined;
  const status = searchParams.get("status") ?? undefined;

  const cycles = await prisma.clarificationCycle.findMany({
    where: {
      candidateId,
      status: status as string | undefined,
    },
    orderBy: { updatedAt: "desc" },
  });
  return NextResponse.json(cycles);
}

export async function POST(req: Request) {
  const data = await req.json();
  const cycle = await prisma.clarificationCycle.create({
    data: {
      candidateId: data.candidateId,
      status: data.status ?? "Draft",
      subjectLine: data.subjectLine,
      introText: data.introText,
      outroText: data.outroText,
      reasonSummary: data.reasonSummary ?? "",
      channel: data.channel ?? "Email",
      questions: data.questions ?? [],
      createdById: data.createdById ?? null,
    },
  });
  return NextResponse.json(cycle, { status: 201 });
}
