import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const jobId = searchParams.get("jobId") ?? undefined;
  const status = searchParams.get("status") ?? undefined;
  const search = searchParams.get("search") ?? undefined;

  const candidates = await prisma.candidate.findMany({
    where: {
      jobId,
      status: status as string | undefined,
      ...(search
        ? {
            OR: [
              { name: { contains: search } },
              { currentTitle: { contains: search } },
            ],
          }
        : {}),
    },
    include: {
      job: {
        select: { title: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  // Transform to include jobTitle for frontend compatibility
  const transformed = candidates.map((c) => ({
    ...c,
    jobTitle: c.job?.title ?? "",
    job: undefined,
  }));

  return NextResponse.json(transformed);
}

export async function POST(req: Request) {
  const data = await req.json();
  const candidate = await prisma.candidate.create({
    data: {
      jobId: data.jobId,
      name: data.name,
      email: data.email ?? null,
      currentTitle: data.currentTitle ?? null,
      currentCompany: data.currentCompany ?? null,
      yearsOfExperience: data.yearsOfExperience ?? null,
      location: data.location ?? null,
      source: data.source ?? "Direct",
      status: data.status ?? "New",
      explicitSkills: data.explicitSkills ?? [],
      inferredSkills: data.inferredSkills ?? [],
    },
  });
  return NextResponse.json(candidate, { status: 201 });
}
