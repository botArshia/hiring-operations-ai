/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { geminiModel, parseJsonResponse } from "@/lib/gemini";
import { prisma } from "@/lib/db";
import { ScoreCard } from "@/types/candidate";
import { generateClarificationQuestionsWithAI } from "@/lib/clarification-ai";

export async function POST(req: Request) {
  try {
    const { candidateId } = await req.json();

    if (!candidateId) {
      return NextResponse.json(
        { error: "candidateId is required" },
        { status: 400 }
      );
    }

    // Fetch candidate with their job and any clarification responses
    const candidate = await prisma.candidate.findUnique({
      where: { id: candidateId },
      include: {
        job: true,
        clarificationCycles: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });

    if (!candidate) {
      return NextResponse.json({ error: "Candidate not found" }, { status: 404 });
    }

    const job = candidate.job;
    const latestClarification = candidate.clarificationCycles[0];

    const hardCriteria = (job.hardCriteria || {}) as Record<string, any>;
    const softCriteria = (job.softCriteria || {}) as Record<string, any>;
    const niceToHave = (job.niceToHave || {}) as Record<string, any>;
    const sourceWeights = (job.sourceWeights || {}) as Record<string, number>;

    // Build clarification context
    let clarificationContext = "";
    if (latestClarification) {
      const questions = latestClarification.questions as Array<{
        id: string;
        text: string;
        answer?: string;
      }>;
      clarificationContext = `
### Recent Clarification Responses:
${questions
  .map(
    (q) =>
      `Q: ${q.text}
A: ${q.answer || "No response yet"}`
  )
  .join("\n\n")}
`;
    }

const prompt = `You are an expert HR screening assistant. Re-score this candidate after receiving clarification responses. Always respect the job's minimum years of experience exactly as provided (do not assume your own range).

## Job: ${job.title}
Department: ${job.department}
Location: ${job.location}
Work Mode: ${job.workMode}
Employment Type: ${job.employmentType}

### Job Description:
${job.jdText || "No job description provided"}

### Hard Criteria (MUST meet):
- Minimum Years of Experience: ${hardCriteria.minYearsExperience || "Not specified"}
- Required Skills: ${JSON.stringify(hardCriteria.requiredSkills || [])}
- Required Locations: ${JSON.stringify(hardCriteria.requiredLocations || [])}
- Required Domains: ${JSON.stringify(hardCriteria.requiredDomains || [])}
- Must Have Keywords: ${JSON.stringify(hardCriteria.mustHaveKeywords || [])}

### Soft Criteria:
- Preferred Domains: ${JSON.stringify(softCriteria.preferredDomains || [])}
- Preferred Company Stages: ${JSON.stringify(softCriteria.preferredCompanyStages || [])}
- Education Preference: ${softCriteria.educationPreference || "No preference"}

### Bonus Points:
- Bonus Skills: ${JSON.stringify(niceToHave.bonusSkills || [])}
- Bonus Experiences: ${JSON.stringify(niceToHave.bonusExperiences || [])}

### Source Weights:
- Referral: ${sourceWeights.referral || 1}x
- Direct: ${sourceWeights.direct || 1}x
- Job Board: ${sourceWeights.jobBoard || 1}x

---

## Candidate: ${candidate.name}
- Current Title: ${candidate.currentTitle || "Unknown"}
- Current Company: ${candidate.currentCompany || "Unknown"}
- Years of Experience: ${candidate.yearsOfExperience ?? "Unknown"}
- Location: ${candidate.location || "Unknown"}
- Source: ${candidate.source}
- Explicit Skills: ${JSON.stringify(candidate.explicitSkills || [])}
- Inferred Skills: ${JSON.stringify(candidate.inferredSkills || [])}

${clarificationContext}

---

Re-evaluate the candidate with the new information and return JSON:
{
  "hardFilterStatus": "PASS" | "FAIL" | "BORDERLINE",
  "hardFilterReasons": ["Array of reasons for the hard filter decision"],
  "softScore": 0-100 (overall match percentage),
  "softScoreBreakdown": {
    "experienceMatch": 0-100,
    "skillsMatch": 0-100,
    "domainFit": 0-100,
    "sourceImpact": 0-100
  },
  "explanationBullets": ["Array of 3-5 key points explaining the updated score"],
  "needsClarification": false,
  "clarificationReason": null
}

Rules:
- Consider the clarification responses to resolve previous uncertainties
- If clarifications resolve concerns, update status accordingly
- Be decisive - avoid BORDERLINE if enough information is now available
- Explain what changed in the explanation bullets

Return ONLY valid JSON.`;

    const result = await geminiModel.generateContent(prompt);
    const responseText = result.response.text();

    const parsed = parseJsonResponse<{
      hardFilterStatus: "PASS" | "FAIL" | "BORDERLINE";
      hardFilterReasons: string[];
      softScore: number;
      softScoreBreakdown: {
        experienceMatch?: number;
        skillsMatch?: number;
        domainFit?: number;
        sourceImpact?: number;
      };
      explanationBullets: string[];
      needsClarification: boolean;
      clarificationReason?: string;
    }>(responseText);

    const sourceMultipliers: Record<string, number> = {
      referral: sourceWeights.referral || 1,
      direct: sourceWeights.direct || 1,
      jobboard: sourceWeights.jobBoard || 1,
      internal: sourceWeights.direct || 1,
    };
    const sourceKey = candidate.source?.toLowerCase?.() || "direct";
    const sourceMultiplier = sourceMultipliers[sourceKey] ?? 1;
    const weightedSoftScore = Math.min(100, Math.round((parsed.softScore || 0) * sourceMultiplier));

    const scoreCard: ScoreCard = {
      candidateId,
      jobId: job.id,
      hardFilterStatus: parsed.hardFilterStatus,
      hardFilterReasons: parsed.hardFilterReasons || [],
      softScore: Math.min(100, Math.max(0, weightedSoftScore)),
      softScoreBreakdown: parsed.softScoreBreakdown || {},
      explanationBullets: parsed.explanationBullets || [],
      needsClarification: parsed.needsClarification || parsed.hardFilterStatus === "BORDERLINE",
      clarificationReason: parsed.clarificationReason,
    };

    const updateData: Record<string, any> = { scoreCard: scoreCard as any };

    if (scoreCard.needsClarification || scoreCard.hardFilterStatus === "BORDERLINE") {
      updateData.status = "Needs Clarification";

      // Avoid duplicate clarification cycles
      const existingCycle = await prisma.clarificationCycle.findFirst({
        where: {
          candidateId,
          status: { in: ["Draft", "Scheduled", "Sent"] },
        },
        orderBy: { createdAt: "desc" },
      });

      if (!existingCycle) {
        const settings = await prisma.workspaceSettings.findFirst();
        const maxQuestions = settings?.maxClarificationQuestions || 4;
        const questions = await generateClarificationQuestionsWithAI(candidate, job, maxQuestions);

        await prisma.clarificationCycle.create({
          data: {
            candidateId,
            status: "Draft",
            subjectLine: `Quick questions about your ${job.title || "application"}`,
            introText: `Hi, thanks for applying to ${job.title || "this position"}. We'd love to clarify a couple of points to make the best decision.`,
            outroText: `Thanks for sharing these details. We'll review and get back to you soon.`,
            reasonSummary: scoreCard.clarificationReason || "Additional information needed to make a decision.",
            channel: "Email",
            questions,
            createdById: null,
          },
        });
      }
    }

    // Save scoreCard (and status when applicable) to database
    await prisma.candidate.update({
      where: { id: candidateId },
      data: updateData,
    });

    return NextResponse.json(scoreCard);
  } catch (error) {
    console.error("Rescore error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to rescore candidate" },
      { status: 500 }
    );
  }
}
