/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Params) {
  const { id } = await params;
  const candidate = await prisma.candidate.findUnique({ where: { id } });
  if (!candidate) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(candidate);
}

export async function PUT(req: Request, { params }: Params) {
  const { id } = await params;
  const data = await req.json();

  const updateData: Record<string, any> = {};

  if ("name" in data) updateData.name = data.name;
  if ("email" in data) updateData.email = data.email ?? null;
  if ("currentTitle" in data) updateData.currentTitle = data.currentTitle ?? null;
  if ("currentCompany" in data) updateData.currentCompany = data.currentCompany ?? null;
  if ("yearsOfExperience" in data) updateData.yearsOfExperience = data.yearsOfExperience ?? null;
  if ("location" in data) updateData.location = data.location ?? null;
  if ("source" in data) updateData.source = data.source ?? "Direct";
  if ("status" in data) updateData.status = data.status;
  if ("explicitSkills" in data) updateData.explicitSkills = data.explicitSkills ?? [];
  if ("inferredSkills" in data) updateData.inferredSkills = data.inferredSkills ?? [];
  if ("scoreCard" in data) updateData.scoreCard = data.scoreCard ?? null;
  if ("jobId" in data) updateData.jobId = data.jobId;

  if (Object.keys(updateData).length === 0) {
    return NextResponse.json({ error: "No fields provided to update" }, { status: 400 });
  }

  const candidate = await prisma.candidate.update({
    where: { id },
    data: updateData,
  });
  return NextResponse.json(candidate);
}

export async function DELETE(_req: Request, { params }: Params) {
  const { id } = await params;
  await prisma.candidate.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
