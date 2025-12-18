import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

type CsvCandidate = {
  name: string;
  email?: string;
  jobTitle?: string;
  source?: string;
  yearsOfExperience?: number;
  location?: string;
  explicitSkills?: string[];
};

export async function POST(req: Request) {
  const rows = (await req.json()) as CsvCandidate[];
  const jobs = await prisma.job.findMany();
  const created: string[] = [];

  for (const row of rows) {
    if (!row.name) continue;
    const job = jobs.find((j) => j.title === row.jobTitle) ?? jobs[0];
    if (!job) continue;
    const skills = row.explicitSkills ?? [];
    const candidate = await prisma.candidate.create({
      data: {
        name: row.name,
        email: row.email ?? null,
        jobId: job.id,
        source: (row.source as string) ?? "Direct",
        yearsOfExperience: row.yearsOfExperience ?? null,
        location: row.location ?? null,
        status: "New",
        explicitSkills: skills,
        inferredSkills: [],
      },
    });
    created.push(candidate.id);
  }

  return NextResponse.json({ created: created.length });
}
