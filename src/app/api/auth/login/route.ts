import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

const COOKIE_NAME = "hrforhr_user";

export async function POST(req: Request) {
  const { name, email } = await req.json();
  if (!email || !name) {
    return NextResponse.json({ error: "Name and email required" }, { status: 400 });
  }

  const user = await prisma.user.upsert({
    where: { email },
    update: { name },
    create: { name, email },
  });

  const res = NextResponse.json(user, { status: 200 });
  res.cookies.set(COOKIE_NAME, user.id, { httpOnly: true, sameSite: "lax", path: "/" });
  return res;
}
