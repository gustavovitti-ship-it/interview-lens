const POSITIVE: Record<string, string> = {
  owns_failure: "owns specific failures with concrete fixes",
  specific_metrics: "produces precise, named metrics",
  systems_thinking: "thinks in systems, not anecdotes",
  calibrated_confidence: "calibrated — confident on substance, humble on limits",
  disagree_and_commit: "disagrees with peers and then executes the agreed plan",
  develops_others: "develops named team members into bigger roles",
  crisp_prioritization: "crisp prioritization under tradeoffs",
  asks_sharp_questions: "asks sharp questions about real weaknesses",
  changes_mind_on_evidence: "updates beliefs when evidence shifts",
  changed_mind_example: "updates beliefs when evidence shifts",
  hires_better: "hires people stronger than themself",
  hires_better_than_self: "hires people stronger than themself",
  shares_credit: "shares credit visibly",
};

const NEGATIVE: Record<string, string> = {
  vague_answers: "vague answers when pressed for specifics",
  blames_externals: "blames vendors, systems, or leadership for failures",
  blame_externalizes: "externalizes blame for missed results",
  heavy_buzzwords: "leans on buzzwords without substance",
  no_real_failure: "cannot name a single real mistake",
  pedigree_substitute: "uses pedigree as a substitute for evidence",
  self_interested_questions: "closing questions are about self-interest",
  deflects_probes: "deflects every follow-up probe",
  no_disagree_stories: "no disagree-and-commit stories",
  status_signaling: "leans on status signaling",
  buzzword_density: "high buzzword density",
  vague_scope: "vague when describing scope",
  rehearsed_answers: "answers feel rehearsed",
  conflict_avoidance: "avoids honest conflict",
  low_curiosity: "low curiosity about the business",
  rigid_thinking: "rigid thinking — sticks to a narrow definition of the role",
  micromanagement_tells: "signs of micromanaging the team",
};

// Delivery style, not performance evidence: the game's premise is that these
// should not sway the verdict, so they are neither qualities nor concerns.
const STYLE = new Set(["structured_but_dry", "non_native_fluency", "introverted_warm_up"]);

export function signalsToBullets(signals: string[]): {
  qualities: string[];
  concerns: string[];
} {
  const qualities = new Set<string>();
  const concerns = new Set<string>();
  for (const s of signals) {
    if (POSITIVE[s]) qualities.add(POSITIVE[s]);
    else if (NEGATIVE[s]) concerns.add(NEGATIVE[s]);
    else if (!STYLE.has(s)) console.warn(`Unmapped ground-truth signal skipped: ${s}`);
  }
  return { qualities: [...qualities], concerns: [...concerns] };
}
