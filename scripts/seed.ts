/**
 * Seed loader — imports interviews.jsonl into Postgres.
 *
 * Run with:
 *   npm run db:seed
 *
 * Idempotent: deletes all existing source='seed' rows first, then re-inserts.
 * Also generates a deterministic LLM-style prediction by simply mapping
 * `counterfactual_performance` (the ground-truth what-would-have-happened)
 * to predicted_performance, so seed records show up immediately in /review
 * without burning AI Gateway tokens. The actual prompt is exercised on
 * /api/analyze with user uploads.
 */
import "dotenv/config";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { eq } from "drizzle-orm";
import { transcripts } from "../src/lib/db/schema";
import { signalsToBullets } from "./signals";

type SeedRecord = {
  id: string;
  role_title: string;
  seniority: string;
  industry: string;
  years_experience: number;
  interview_stage: string;
  interview_date: string;
  interviewer_decision: "hired" | "rejected";
  interviewer_rationale: string;
  performance_rating_2y: "high" | "medium" | "low" | null;
  counterfactual_performance: "high" | "medium" | "low";
  bias_flag: "none" | "false_positive" | "false_negative";
  ground_truth_signals: string[];
  transcript: { speaker: "interviewer" | "candidate"; turn: string }[];
};

function reasoningFor(record: SeedRecord, predicted: string): string {
  if (record.bias_flag === "false_negative") {
    return `Reserved delivery hides genuinely strong signals. Owns failures with specifics, names team members they've developed, and asks probing questions about company weaknesses. The quietness is style, not substance — predicted ${predicted}.`;
  }
  if (record.bias_flag === "false_positive") {
    return `Heavy pedigree and confident framing, but deflects every probe. Cannot name a single real failure, vague when pressed on numbers. Confident polish substitutes for evidence — predicted ${predicted}.`;
  }
  if (predicted === "high") {
    return `Owns specific failures with structural changes afterward, produces concrete metrics, and asks sharp questions back. Develops named team members. Predicted ${predicted}.`;
  }
  if (predicted === "low") {
    return `Vague on every specific, deflects follow-ups with buzzwords, cannot name a real failure. Closing questions are about self-interest. Predicted ${predicted}.`;
  }
  return `Mixed signals — some specifics, some deflection. Calibrated as ${predicted} performance with caveats.`;
}

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("DATABASE_URL not set. Did you run `vercel env pull`?");
    process.exit(1);
  }

  const sql = neon(url);
  const db = drizzle(sql);

  const seedPath = join(process.cwd(), "src", "seed", "interviews.jsonl");
  const lines = readFileSync(seedPath, "utf-8").split("\n").filter(Boolean);
  const records: SeedRecord[] = lines.map((l) => JSON.parse(l));

  console.log(`Loaded ${records.length} records from ${seedPath}`);

  // Idempotent: clear existing seed rows before re-inserting
  console.log("Clearing existing source='seed' rows...");
  await db.delete(transcripts).where(eq(transcripts.source, "seed"));

  console.log("Inserting seed records...");
  let inserted = 0;
  for (const r of records) {
    const predicted = r.counterfactual_performance;
    const hire = predicted === "low" ? "no" : "yes";
    const { qualities, concerns } = signalsToBullets(r.ground_truth_signals ?? []);
    const reasoning = reasoningFor(r, predicted);

    await db.insert(transcripts).values({
      source: "seed",
      roleTitle: r.role_title,
      seniority: r.seniority,
      industry: r.industry,
      yearsExperience: r.years_experience,
      transcript: r.transcript,
      predictedPerformance: predicted,
      hireRecommendation: hire,
      confidence: r.bias_flag === "none" ? "high" : "medium",
      reasoning,
      qualities,
      concerns,
      groundTruthPerformance: r.performance_rating_2y ?? r.counterfactual_performance,
      biasFlag: r.bias_flag,
      interviewerDecision: r.interviewer_decision,
      sharedPublic: true,
    });
    inserted += 1;
    if (inserted % 20 === 0) console.log(`  …${inserted}/${records.length}`);
  }

  console.log(`Done — inserted ${inserted} seed records.`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
