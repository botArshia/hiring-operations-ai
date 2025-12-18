import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Params) {
  const { id } = await params;
  const cycle = await prisma.clarificationCycle.findUnique({ where: { id } });
  if (!cycle) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(cycle);
}

export async function PUT(req: Request, { params }: Params) {
  const { id } = await params;
  const data = await req.json();
  const cycle = await prisma.clarificationCycle.update({
    where: { id },
    data: {
      status: data.status,
      subjectLine: data.subjectLine,
      introText: data.introText,
      outroText: data.outroText,
      reasonSummary: data.reasonSummary,
      channel: data.channel,
      questions: data.questions ?? [],
    },
  });
  return NextResponse.json(cycle);
}

export async function DELETE(_req: Request, { params }: Params) {
  const { id } = await params;
  await prisma.clarificationCycle.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
