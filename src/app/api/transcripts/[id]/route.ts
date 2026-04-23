import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { transcripts, votes } from "@/lib/db/schema";
import { getVoterSession } from "@/lib/session";

export const runtime = "nodejs";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  try {
    const row = await db.query.transcripts.findFirst({
      where: (t, { eq, and }) =>
        and(eq(t.id, id), eq(t.softDeleted, false)),
    });
    if (!row) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    // Has the current voter already voted on this transcript?
    const session = await getVoterSession();
    let myVote: { wouldHire: string; comment: string | null } | null = null;
    if (session) {
      const v = await db.query.votes.findFirst({
        where: (v, { eq, and }) =>
          and(eq(v.transcriptId, id), eq(v.voterSession, session)),
      });
      if (v) myVote = { wouldHire: v.wouldHire, comment: v.comment };
    }

    // Aggregate vote counts (always returned; safe to know totals).
    const allVotes = await db
      .select({ wouldHire: votes.wouldHire })
      .from(votes)
      .where(eq(votes.transcriptId, id));
    const breakdown = {
      yes: allVotes.filter((v) => v.wouldHire === "yes").length,
      no: allVotes.filter((v) => v.wouldHire === "no").length,
      maybe: allVotes.filter((v) => v.wouldHire === "maybe").length,
      total: allVotes.length,
    };

    const reveal = !!myVote;

    return NextResponse.json({
      id: row.id,
      roleTitle: row.roleTitle,
      seniority: row.seniority,
      industry: row.industry,
      yearsExperience: row.yearsExperience,
      transcript: row.transcript,
      source: row.source,
      myVote,
      voteBreakdown: breakdown,
      // AI verdict + ground truth gated by reveal flag
      ai: reveal
        ? {
            predictedPerformance: row.predictedPerformance,
            hireRecommendation: row.hireRecommendation,
            confidence: row.confidence,
            reasoning: row.reasoning,
            qualities: row.qualities,
            concerns: row.concerns,
          }
        : null,
      groundTruth:
        reveal && row.source === "seed"
          ? {
              performance: row.groundTruthPerformance,
              biasFlag: row.biasFlag,
              interviewerDecision: row.interviewerDecision,
            }
          : null,
    });
  } catch (err) {
    console.error("[/api/transcripts/:id] error", err);
    return NextResponse.json(
      { error: "Failed to load transcript" },
      { status: 500 },
    );
  }
}
