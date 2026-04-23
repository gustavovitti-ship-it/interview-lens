export type Speaker = "interviewer" | "candidate";

export type TranscriptTurn = {
  speaker: Speaker;
  turn: string;
};

export type Seniority =
  | "manager"
  | "senior_manager"
  | "director"
  | "vp"
  | "c_level";

export type Performance = "high" | "medium" | "low";
export type HireRec = "yes" | "no";
export type Confidence = "high" | "medium" | "low";

export type CandidateMetadata = {
  roleTitle: string;
  seniority?: Seniority | string;
  industry?: string;
  yearsExperience?: number;
};

export type AnalysisResult = {
  reasoning: string;
  predictedPerformance: Performance;
  hireRecommendation: HireRec;
  confidence: Confidence;
  qualities: string[];
  concerns: string[];
};
