import { CandidateProfile, ScoreCard } from "./candidate";

export type AIConfidenceMap = {
  [field: string]: number;
};

export type AIParseResponse = {
  profile: CandidateProfile;
  confidence: AIConfidenceMap;
};

export type AIScoringResponse = ScoreCard;

export type AIClarificationQuestion = {
  id: string;
  text: string;
  isStandard: boolean;
};

export type AIClarificationQuestionResponse = {
  candidateId: string;
  jobId: string;
  questions: AIClarificationQuestion[];
};

export type AIRescoreResponse = ScoreCard;
