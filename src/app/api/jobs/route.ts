import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  const jobs = await prisma.job.findMany({
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(jobs);
}

export async function POST(req: Request) {
  const data = await req.json();
  const job = await prisma.job.create({
    data: {
      title: data.title,
      department: data.department,
      location: data.location,
      workMode: data.workMode,
      employmentType: data.employmentType,
      status: data.status ?? "draft",
      jdText: data.jdText ?? null,
       jdLink: data.jdLink ?? null,
      hardCriteria: data.hardCriteria ?? {},
      softCriteria: data.softCriteria ?? {},
      niceToHave: data.niceToHave ?? {},
      sourceWeights: data.sourceWeights ?? {},
      targetShortlistSize: data.targetShortlistSize ?? null,
    },
  });
  return NextResponse.json(job, { status: 201 });
}
