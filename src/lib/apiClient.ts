import {
  AIClarificationQuestionResponse,
  AIParseResponse,
  AIRescoreResponse,
  AIScoringResponse,
} from "@/types/ai";
import { logAIPayload } from "./aiDebugStore";

async function handleResponse<T>(res: Response, label: string): Promise<T> {
  if (!res.ok) {
    const message = await res.text();
    logAIPayload(`${label} error`, message);
    throw new Error(message || `Request failed: ${res.status}`);
  }
  const data = (await res.json()) as T;
  logAIPayload(label, data);
  return data;
}

export async function parseCV(file: File): Promise<AIParseResponse> {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch("/api/ai/parse-cv", { method: "POST", body: formData });
  return handleResponse<AIParseResponse>(res, "parse-cv");
}

export async function scoreCandidate(
  candidateId: string,
  jobId: string,
): Promise<AIScoringResponse> {
  const res = await fetch("/api/ai/score", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ candidateId, jobId }),
  });
  return handleResponse<AIScoringResponse>(res, "score");
}

export async function generateClarificationQuestions(
  candidateId: string,
  jobId: string,
): Promise<AIClarificationQuestionResponse> {
  const res = await fetch("/api/ai/generate-questions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ candidateId, jobId }),
  });
  return handleResponse<AIClarificationQuestionResponse>(res, "generate-questions");
}

export async function rescoreCandidate(candidateId: string): Promise<AIRescoreResponse> {
  const res = await fetch("/api/ai/rescore", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ candidateId }),
  });
  return handleResponse<AIRescoreResponse>(res, "rescore");
}
