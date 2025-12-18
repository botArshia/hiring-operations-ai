/* eslint-disable @typescript-eslint/no-explicit-any */
import { geminiModel, parseJsonResponse } from "@/lib/gemini";

type WithCriteria = {
  hardCriteria?: Record<string, any>;
  softCriteria?: Record<string, any>;
};

export type ClarificationQuestion = {
  id: string;
  text: string;
  isStandard: boolean;
};

function fallbackQuestions(requiredSkills: string[] = [], jobTitle?: string): ClarificationQuestion[] {
  const skillHint = requiredSkills[0] ? ` experience with ${requiredSkills.slice(0, 2).join(", ")}` : "";
  return [
    {
      id: "q1",
      text: `Could you share a short example of your hands-on${skillHint || ""} relevant to the ${
        jobTitle || "role"
      }?`,
      isStandard: false,
    },
    {
      id: "q2",
      text: "What is your current notice period and earliest potential start date?",
      isStandard: true,
    },
    {
      id: "q3",
      text: "Are you open to the stated location/work mode and time-zone expectations for this role?",
      isStandard: true,
    },
  ];
}

export async function generateClarificationQuestionsWithAI(
  candidate: any,
  job: WithCriteria & { title?: string; department?: string; location?: string; jdText?: string },
  maxQuestions = 4,
): Promise<ClarificationQuestion[]> {
  try {
    const hardCriteria = (job.hardCriteria || {}) as Record<string, any>;

    const prompt = `You are an expert HR assistant. Generate clarification questions to ask a borderline candidate.

## Job: ${job.title || "Role"}
Department: ${job.department || "Unknown"}
Location: ${job.location || "Not specified"}

### Key Requirements:
- Minimum Years of Experience: ${hardCriteria.minYearsExperience || "Not specified"}
- Required Skills: ${JSON.stringify(hardCriteria.requiredSkills || [])}
- Required Locations: ${JSON.stringify(hardCriteria.requiredLocations || [])}

### Job Description:
${job.jdText || "Not provided"}

---

## Candidate: ${candidate.name || "Candidate"}
- Current Title: ${candidate.currentTitle || "Unknown"}
- Current Company: ${candidate.currentCompany || "Unknown"}
- Years of Experience: ${candidate.yearsOfExperience ?? "Unknown"}
- Location: ${candidate.location || "Unknown"}
- Skills: ${JSON.stringify([...(candidate.explicitSkills || []), ...(candidate.inferredSkills || [])])}

---

Generate ${maxQuestions} clarification questions to help determine if this candidate should be shortlisted or rejected.

Focus on:
1. Filling gaps in missing information
2. Verifying skills or experience that seem unclear
3. Understanding availability, location flexibility, or work authorization if relevant
4. Assessing domain knowledge related to the JD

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

    const questions: ClarificationQuestion[] = (parsed.questions || []).map((q, index) => ({
      id: q.id || `q${index + 1}`,
      text: q.text,
      isStandard: q.isStandard ?? false,
    }));

    if (questions.length) {
      return questions;
    }

    return fallbackQuestions(hardCriteria.requiredSkills as string[] | undefined, job.title);
  } catch (error) {
    console.error("Clarification question generation failed, using fallback", error);
    const hardCriteria = (job.hardCriteria || {}) as Record<string, any>;
    return fallbackQuestions(hardCriteria.requiredSkills as string[] | undefined, job.title);
  }
}
