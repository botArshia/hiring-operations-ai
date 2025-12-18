import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  console.warn("⚠️ GEMINI_API_KEY not set - AI features will fail");
}

const genAI = new GoogleGenerativeAI(apiKey || "");

// Use Gemini 2.0 Flash for speed and cost efficiency
export const geminiModel = genAI.getGenerativeModel({ 
  model: "gemini-2.0-flash",
  generationConfig: {
    temperature: 0.3, // Lower temperature for more consistent outputs
    topP: 0.8,
    maxOutputTokens: 4096,
  },
});

// Helper to parse JSON from Gemini response (handles markdown code blocks)
export function parseJsonResponse<T>(text: string): T {
  // Remove markdown code blocks if present
  let cleaned = text.trim();
  if (cleaned.startsWith("```json")) {
    cleaned = cleaned.slice(7);
  } else if (cleaned.startsWith("```")) {
    cleaned = cleaned.slice(3);
  }
  if (cleaned.endsWith("```")) {
    cleaned = cleaned.slice(0, -3);
  }
  return JSON.parse(cleaned.trim()) as T;
}

export { genAI };

