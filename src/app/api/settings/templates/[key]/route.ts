import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

type Params = { params: Promise<{ key: string }> };

export async function GET(_req: Request, { params }: Params) {
  const { key } = await params;
  const template = await prisma.emailTemplate.findUnique({ where: { key } });
  if (!template) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(template);
}

export async function PUT(req: Request, { params }: Params) {
  const { key } = await params;
  const data = await req.json();
  const template = await prisma.emailTemplate.upsert({
    where: { key },
    update: {
      name: data.name,
      subject: data.subject,
      body: data.body,
    },
    create: {
      key,
      name: data.name ?? key,
      subject: data.subject ?? "",
      body: data.body ?? "",
    },
  });
  return NextResponse.json(template);
}
