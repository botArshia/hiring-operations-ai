import { NextResponse } from "next/server";
import { geminiModel, parseJsonResponse } from "@/lib/gemini";
import { prisma } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const { candidateId, jobId, questions } = await req.json();

    if (!candidateId || !jobId) {
      return NextResponse.json({ error: "candidateId and jobId are required" }, { status: 400 });
    }

    const [candidate, job] = await Promise.all([
      prisma.candidate.findUnique({ where: { id: candidateId } }),
      prisma.job.findUnique({ where: { id: jobId } }),
    ]);

    if (!candidate) return NextResponse.json({ error: "Candidate not found" }, { status: 404 });
    if (!job) return NextResponse.json({ error: "Job not found" }, { status: 404 });

    const questionsList: Array<{ id: string; text: string }> = Array.isArray(questions)
      ? questions
      : [];

    const prompt = `You are an expert hiring coordinator. Write a short clarification email using the job and candidate context below.

## Job
- Title: ${job.title}
- Department: ${job.department}
- Location: ${job.location}
- Work mode: ${job.workMode}
- Employment type: ${job.employmentType}

## Candidate
- Name: ${candidate.name}
- Current title: ${candidate.currentTitle || "Unknown"}
- Current company: ${candidate.currentCompany || "Unknown"}
- Location: ${candidate.location || "Unknown"}

## Clarification questions to include:
${questionsList.length ? questionsList.map((q) => `- ${q.text}`).join("\n") : "- Keep it to 3-5 concise questions about gaps or required skills."}

Return JSON only:
{
  "subjectLine": "Quick questions about your ${job.title} application",
  "introText": "A short, warm intro inviting the candidate to answer the questions",
  "outroText": "A short, appreciative closing line"
}`;

    const result = await geminiModel.generateContent(prompt);
    const responseText = result.response.text();
    const parsed = parseJsonResponse<{
      subjectLine: string;
      introText: string;
      outroText: string;
    }>(responseText);

    return NextResponse.json({
      subjectLine: parsed.subjectLine || `Quick questions about your ${job.title} application`,
      introText:
        parsed.introText ||
        `Hi ${candidate.name}, thanks for applying to ${job.title}. We’d love to clarify a couple of points to make the best decision.`,
      outroText:
        parsed.outroText ||
        "Thanks for sharing these details. We’ll review and get back to you soon.",
    });
  } catch (error) {
    console.error("Generate clarification email error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to generate email" },
      { status: 500 },
    );
  }
}
