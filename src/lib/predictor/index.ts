import { generateObject } from "ai";
import { z } from "zod";
import { SYSTEM_INSTRUCTIONS, buildPrompt } from "./prompt";
import type {
  AnalysisResult,
  CandidateMetadata,
  TranscriptTurn,
} from "../types";

// AI Gateway routes plain "provider/model" strings when AI_GATEWAY_API_KEY is set.
// Primary + fallback are tried in order; failures cascade.
const PRIMARY_MODEL = "anthropic/claude-sonnet-4.6";
const FALLBACK_MODEL = "openai/gpt-5";

const ResultSchema = z.object({
  reasoning: z
    .string()
    .min(20)
    .describe(
      "2-4 sentences walking through the key signals you saw, what they mean, and how confident you are.",
    ),
  predicted_performance: z
    .enum(["high", "medium", "low"])
    .describe("Predicted 2-year performance tier."),
  hire_recommendation: z
    .enum(["yes", "no"])
    .describe("Would you recommend hiring this person?"),
  confidence: z
    .enum(["high", "medium", "low"])
    .describe("Confidence in the prediction."),
  qualities: z
    .array(z.string().min(3))
    .min(0)
    .max(8)
    .describe(
      "3-6 short bullet phrases (not full sentences) describing positive behavioral signals.",
    ),
  concerns: z
    .array(z.string().min(3))
    .min(0)
    .max(8)
    .describe(
      "3-6 short bullet phrases (not full sentences) describing red flags or concerns.",
    ),
});

async function tryModel(
  model: string,
  metadata: CandidateMetadata,
  transcript: TranscriptTurn[],
): Promise<AnalysisResult> {
  const prompt = buildPrompt(metadata, transcript);
  const { object } = await generateObject({
    model,
    schema: ResultSchema,
    system: SYSTEM_INSTRUCTIONS,
    prompt,
    temperature: 0.2,
  });

  return {
    reasoning: object.reasoning,
    predictedPerformance: object.predicted_performance,
    hireRecommendation: object.hire_recommendation,
    confidence: object.confidence,
    qualities: object.qualities,
    concerns: object.concerns,
  };
}

export async function analyzeTranscript(
  metadata: CandidateMetadata,
  transcript: TranscriptTurn[],
): Promise<AnalysisResult & { modelUsed: string }> {
  const errors: string[] = [];
  for (const model of [PRIMARY_MODEL, FALLBACK_MODEL]) {
    try {
      const result = await tryModel(model, metadata, transcript);
      return { ...result, modelUsed: model };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`[predictor] model=${model} failed: ${msg}`);
      errors.push(`${model}: ${msg}`);
    }
  }
  throw new Error(
    `All models failed via AI Gateway. Errors:\n${errors.join("\n")}`,
  );
}
