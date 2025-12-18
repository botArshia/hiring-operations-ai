import { NextResponse } from "next/server";
import { geminiModel, parseJsonResponse } from "@/lib/gemini";

export async function POST(req: Request) {
  try {
    const { jdText, jdLink } = await req.json();

    if (!jdText && !jdLink) {
      return NextResponse.json(
        { error: "Either jdText or jdLink is required" },
        { status: 400 }
      );
    }

    let jobDescription = jdText || "";

    // If a link is provided and no text, try to fetch the content
    if (jdLink && !jdText) {
      try {
        const response = await fetch(jdLink, {
          headers: {
            "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          },
        });
        if (response.ok) {
          const html = await response.text();
          // Basic HTML to text conversion - extract text content
          const textContent = html
            .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
            .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
            .replace(/<[^>]+>/g, " ")
            .replace(/&nbsp;/g, " ")
            .replace(/&amp;/g, "&")
            .replace(/&lt;/g, "<")
            .replace(/&gt;/g, ">")
            .replace(/\s+/g, " ")
            .trim();
          
          // Check if we got meaningful content (at least 200 chars of text)
          if (textContent.length > 200) {
            jobDescription = textContent.slice(0, 15000);
          } else {
            // Most job boards are JS-rendered, return error
            return NextResponse.json(
              { 
                error: "Could not fetch JD from link (the page may require JavaScript). Please paste the job description text directly.",
                hint: "Copy the JD text from the job posting page and paste it in the 'Job description' field."
              },
              { status: 422 }
            );
          }
        } else {
          return NextResponse.json(
            { error: `Could not fetch JD from link (HTTP ${response.status}). Please paste the job description text directly.` },
            { status: 422 }
          );
        }
      } catch (fetchError) {
        console.error("Failed to fetch JD link:", fetchError);
        return NextResponse.json(
          { error: "Could not fetch JD from link. Please paste the job description text directly." },
          { status: 422 }
        );
      }
    }
    
    // Final check - make sure we have content
    if (!jobDescription || jobDescription.length < 50) {
      return NextResponse.json(
        { error: "No job description content to analyze. Please paste the JD text." },
        { status: 400 }
      );
    }

    const prompt = `You are an expert HR assistant. Analyze this job description and extract the key requirements.

Job Description:
---
${jobDescription}
---

Extract requirements and return JSON with these fields:
{
  "hardCriteria": {
    "minYearsExperience": number (estimated minimum years required, 0 if entry-level/not specified),
    "requiredSkills": ["array", "of", "must-have", "technical", "skills"],
    "requiredLocations": ["array", "of", "required", "locations"] (empty if remote/flexible),
    "requiredDomains": ["array", "of", "required", "domain", "experience"],
    "mustHaveKeywords": ["key", "terms", "that", "must", "appear"]
  },
  "softCriteria": {
    "preferredDomains": ["preferred", "but", "not", "required", "domains"],
    "preferredCompanyStages": ["Seed", "Series A/B", "Late stage", "Enterprise", "Agency"],
    "educationPreference": "No preference" | "Tier 1" | "Tier 1 & 2"
  },
  "niceToHave": {
    "bonusSkills": ["extra", "nice-to-have", "skills"],
    "bonusExperiences": ["bonus", "experience", "areas"]
  },
  "suggestedTitle": "Job title if you can infer it",
  "suggestedDepartment": "Department name"
}

Guidelines:
- requiredSkills: Focus on technical skills, tools, languages, frameworks explicitly required
- requiredDomains: Industry verticals like "SaaS", "Fintech", "Healthcare", "E-commerce"
- mustHaveKeywords: Important terms that should appear in a good candidate's resume
- bonusSkills: Skills mentioned as "nice to have" or "preferred"
- bonusExperiences: Experience areas that give bonus points (e.g., "led teams", "startup experience")
- Be specific - extract actual skill names, not vague terms
- Keep arrays focused: 5-10 items max for skills, 3-5 for domains
- preferredCompanyStages: Only include from the allowed values

Return ONLY valid JSON.`;

    const result = await geminiModel.generateContent(prompt);
    const responseText = result.response.text();

    const extracted = parseJsonResponse<{
      hardCriteria: {
        minYearsExperience: number;
        requiredSkills: string[];
        requiredLocations: string[];
        requiredDomains: string[];
        mustHaveKeywords: string[];
      };
      softCriteria: {
        preferredDomains: string[];
        preferredCompanyStages: string[];
        educationPreference: string;
      };
      niceToHave: {
        bonusSkills: string[];
        bonusExperiences: string[];
      };
      suggestedTitle?: string;
      suggestedDepartment?: string;
    }>(responseText);

    // Validate and clean up the response
    const validCompanyStages = ["Seed", "Series A/B", "Late stage", "Enterprise", "Agency"];
    const validEducation = ["No preference", "Tier 1", "Tier 1 & 2"];

    const response = {
      hardCriteria: {
        minYearsExperience: Math.max(0, extracted.hardCriteria?.minYearsExperience || 0),
        requiredSkills: extracted.hardCriteria?.requiredSkills || [],
        requiredLocations: extracted.hardCriteria?.requiredLocations || [],
        requiredDomains: extracted.hardCriteria?.requiredDomains || [],
        mustHaveKeywords: extracted.hardCriteria?.mustHaveKeywords || [],
      },
      softCriteria: {
        preferredDomains: extracted.softCriteria?.preferredDomains || [],
        preferredCompanyStages: (extracted.softCriteria?.preferredCompanyStages || []).filter(
          (s) => validCompanyStages.includes(s)
        ),
        educationPreference: validEducation.includes(extracted.softCriteria?.educationPreference || "")
          ? extracted.softCriteria.educationPreference
          : "No preference",
      },
      niceToHave: {
        bonusSkills: extracted.niceToHave?.bonusSkills || [],
        bonusExperiences: extracted.niceToHave?.bonusExperiences || [],
      },
      suggestedTitle: extracted.suggestedTitle,
      suggestedDepartment: extracted.suggestedDepartment,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("JD extraction error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to extract JD requirements" },
      { status: 500 }
    );
  }
}

