import type { CandidateMetadata, TranscriptTurn } from "../types";
import { fewShotExamples } from "./few-shot";
import { formatTranscript } from "../transcript";

export const SYSTEM_INSTRUCTIONS = `You are a senior hiring evaluator reviewing finance leadership interview transcripts. Your job is to predict, from the transcript alone, what this candidate's ACTUAL performance would be 2 years after being hired.

KEY PRINCIPLES:

Look for BEHAVIOR, not polish. Great candidates often have unassuming delivery. Charismatic candidates often deflect when probed on specifics.

RED FLAGS of LOW performers:
- Vague answers; can't produce specific numbers when pressed
- Blames externals (vendors, systems, leadership) for failures
- Heavy buzzwords without substance
- Can't name a single real mistake
- No "disagree and commit" stories
- Doesn't ask sharp questions back
- Uses pedigree/status as substitute for evidence

GREEN FLAGS of HIGH performers:
- Owns specific failures with concrete structural changes they made afterward
- Produces specific metrics (not "meaningful", "substantial")
- Describes times they changed their mind based on evidence
- Develops team members into roles beyond themselves (with names and outcomes)
- Asks sharp, probing questions about the company's real weaknesses
- Calibrated confidence: confident on substance, humble on limits

AMBIGUOUS signals — DO NOT let these drive your prediction:
- Non-native English / language friction
- Reserved or introverted delivery
- Industry-switcher who doesn't know your domain
- Structured/dry answers without warmth

These can MASK excellent leaders. A reserved candidate with strong substance is often a high performer who was misread. A charismatic candidate with weak substance is often a false hire.

You must return STRUCTURED JSON. Keep "qualities" and "concerns" to 3-6 short bullet phrases each (not full sentences). "reasoning" is 2-4 sentences walking through the key signals.`;

function formatExample(ex: (typeof fewShotExamples)[number]): string {
  return `--- EXAMPLE: ${ex.label.replace(/_/g, " ").toUpperCase()} ---
Role: ${ex.roleTitle} (${ex.seniority}, ${ex.industry})
Years experience: ${ex.yearsExperience}

Transcript:
${formatTranscript(ex.transcript)}

Correct answer:
${JSON.stringify(ex.correctAnswer, null, 2)}
`;
}

export function buildPrompt(
  metadata: CandidateMetadata,
  transcript: TranscriptTurn[],
): string {
  const examples = fewShotExamples.map(formatExample).join("\n\n");
  return `EXAMPLES:

${examples}

--- NOW EVALUATE THIS CANDIDATE ---
Role: ${metadata.roleTitle}${
    metadata.seniority ? ` (${metadata.seniority}` : ""
  }${metadata.industry ? `, ${metadata.industry})` : metadata.seniority ? ")" : ""}
Years experience: ${metadata.yearsExperience ?? "unknown"}

Transcript:
${formatTranscript(transcript)}

Return the structured JSON answer only.`;
}
