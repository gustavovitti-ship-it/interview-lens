import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const revalidate = 3600; // cache for an hour

/**
 * Headline stats from the original 20-record evaluation. Hard-coded for now —
 * the experiment ran offline against the held-out test set; we don't recompute
 * here. If you re-run evaluate.py later, update these numbers.
 */
export async function GET() {
  return NextResponse.json({
    sampleSize: 20,
    performanceAccuracy: 0.95,
    hireDecisionAccuracy: 0.8,
    humanHireDecisionAccuracy: 0.5,
    hiringMistakesCaught: { caught: 4, total: 4 },
    datasetSize: 100,
    updatedAt: "2026-04-22",
  });
}
