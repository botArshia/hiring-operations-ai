import { NextResponse } from "next/server";
import { geminiModel, parseJsonResponse } from "@/lib/gemini";
import { prisma } from "@/lib/db";
import { AIClarificationQuestionResponse, AIClarificationQuestion } from "@/types/ai";

export async function POST(req: Request) {
  try {
    const { candidateId, jobId } = await req.json();

    if (!candidateId || !jobId) {
      return NextResponse.json(
        { error: "candidateId and jobId are required" },
        { status: 400 }
      );
    }

    // Fetch candidate and job from database
    const [candidate, job, settings] = await Promise.all([
      prisma.candidate.findUnique({ where: { id: candidateId } }),
      prisma.job.findUnique({ where: { id: jobId } }),
      prisma.workspaceSettings.findFirst(),
    ]);

    if (!candidate) {
      return NextResponse.json({ error: "Candidate not found" }, { status: 404 });
    }
    if (!job) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    const maxQuestions = settings?.maxClarificationQuestions || 4;
    const hardCriteria = job.hardCriteria as Record<string, unknown>;

    const prompt = `You are an expert HR assistant. Generate clarification questions to ask a borderline candidate.

## Job: ${job.title}
Department: ${job.department}
Location: ${job.location}

### Key Requirements:
- Minimum Years of Experience: ${hardCriteria.minYearsExperience || "Not specified"}
- Required Skills: ${JSON.stringify(hardCriteria.requiredSkills || [])}
- Required Locations: ${JSON.stringify(hardCriteria.requiredLocations || [])}

### Job Description:
${job.jdText || "Not provided"}

---

## Candidate: ${candidate.name}
- Current Title: ${candidate.currentTitle || "Unknown"}
- Current Company: ${candidate.currentCompany || "Unknown"}
- Years of Experience: ${candidate.yearsOfExperience ?? "Unknown"}
- Location: ${candidate.location || "Unknown"}
- Skills: ${JSON.stringify([...(candidate.explicitSkills as string[] || []), ...(candidate.inferredSkills as string[] || [])])}

---

Generate ${maxQuestions} clarification questions to help determine if this candidate should be shortlisted or rejected.

Focus on:
1. Filling gaps in missing information
2. Verifying skills or experience that seem unclear
3. Understanding availability, location flexibility, or work authorization if relevant
4. Assessing cultural fit or specific domain knowledge

Return JSON:
{
  "questions": [
    {
      "id": "q1",
      "text": "The clarification question",
      "isStandard": false
    }
  ]
}

Rules:
- Generate exactly ${maxQuestions} questions
- Questions should be professional, concise, and answerable in 1-3 sentences
- isStandard = true for generic questions (availability, notice period, etc.)
- isStandard = false for job/candidate-specific questions
- Don't ask for information already clearly provided

Return ONLY valid JSON.`;

    const result = await geminiModel.generateContent(prompt);
    const responseText = result.response.text();

    const parsed = parseJsonResponse<{
      questions: Array<{
        id: string;
        text: string;
        isStandard: boolean;
      }>;
    }>(responseText);

    // Ensure proper IDs
    const questions: AIClarificationQuestion[] = (parsed.questions || []).map(
      (q, index) => ({
        id: q.id || `q${index + 1}`,
        text: q.text,
        isStandard: q.isStandard || false,
      })
    );

    const response: AIClarificationQuestionResponse = {
      candidateId,
      jobId,
      questions,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("Generate questions error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to generate questions" },
      { status: 500 }
    );
  }
}
