import { NextResponse } from "next/server";
import { geminiModel, parseJsonResponse } from "@/lib/gemini";
import { AIParseResponse } from "@/types/ai";
import { CandidateProfile } from "@/types/candidate";

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // Read file content
    const fileContent = await file.text();

    const prompt = `You are an expert HR assistant. Parse this CV/resume and extract candidate information.

CV/Resume Content:
---
${fileContent}
---

Extract the following information and return as JSON:
{
  "name": "Full name of the candidate",
  "email": "Email address if found, null otherwise",
  "currentTitle": "Current or most recent job title, null if not found",
  "currentCompany": "Current or most recent company, null if not found",
  "yearsOfExperience": number representing total years of professional experience (estimate from work history if not explicit),
  "location": "Location/city if mentioned, null otherwise",
  "linkedInUrl": "LinkedIn URL if found, null otherwise",
  "portfolioUrl": "Portfolio/GitHub/personal website if found, null otherwise",
  "explicitSkills": ["array", "of", "skills", "explicitly", "mentioned"],
  "inferredSkills": ["array", "of", "skills", "inferred", "from", "experience"],
  "confidence": {
    "name": 0.0-1.0 confidence score,
    "email": 0.0-1.0,
    "currentTitle": 0.0-1.0,
    "currentCompany": 0.0-1.0,
    "yearsOfExperience": 0.0-1.0,
    "location": 0.0-1.0,
    "explicitSkills": 0.0-1.0,
    "inferredSkills": 0.0-1.0
  }
}

Return ONLY valid JSON, no markdown or explanations.`;

    const result = await geminiModel.generateContent(prompt);
    const responseText = result.response.text();

    const parsed = parseJsonResponse<{
      name: string;
      email?: string;
      currentTitle?: string;
      currentCompany?: string;
      yearsOfExperience?: number;
      location?: string;
      linkedInUrl?: string;
      portfolioUrl?: string;
      explicitSkills: string[];
      inferredSkills: string[];
      confidence: Record<string, number>;
    }>(responseText);

    const profile: Partial<CandidateProfile> = {
      name: parsed.name,
      email: parsed.email,
      currentTitle: parsed.currentTitle,
      currentCompany: parsed.currentCompany,
      yearsOfExperience: parsed.yearsOfExperience,
      location: parsed.location,
      linkedInUrl: parsed.linkedInUrl,
      portfolioUrl: parsed.portfolioUrl,
      explicitSkills: Array.isArray(parsed.explicitSkills) ? parsed.explicitSkills.filter(Boolean) : [],
      inferredSkills: Array.isArray(parsed.inferredSkills) ? parsed.inferredSkills.filter(Boolean) : [],
    };

    const response: AIParseResponse = {
      profile: profile as CandidateProfile,
      confidence: parsed.confidence || {},
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("CV parsing error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to parse CV" },
      { status: 500 }
    );
  }
}
