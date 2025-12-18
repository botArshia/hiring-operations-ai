import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Params) {
  const { id } = await params;
  const job = await prisma.job.findUnique({ where: { id } });
  if (!job) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(job);
}

export async function PUT(req: Request, { params }: Params) {
  const { id } = await params;
  const data = await req.json();
  const job = await prisma.job.update({
    where: { id },
    data: {
      title: data.title,
      department: data.department,
      location: data.location,
      workMode: data.workMode,
      employmentType: data.employmentType,
      status: data.status,
      jdText: data.jdText ?? null,
      jdLink: data.jdLink ?? null,
      hardCriteria: data.hardCriteria ?? {},
      softCriteria: data.softCriteria ?? {},
      niceToHave: data.niceToHave ?? {},
      sourceWeights: data.sourceWeights ?? {},
      targetShortlistSize: data.targetShortlistSize ?? null,
    },
  });
  return NextResponse.json(job);
}

export async function DELETE(_req: Request, { params }: Params) {
  const { id } = await params;
  await prisma.job.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
