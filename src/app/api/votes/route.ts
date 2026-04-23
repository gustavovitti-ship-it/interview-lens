import { NextResponse } from "next/server";
import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { transcripts, votes } from "@/lib/db/schema";
import { getOrCreateVoterSession } from "@/lib/session";

export const runtime = "nodejs";

const Body = z.object({
  transcriptId: z.string().uuid(),
  wouldHire: z.enum(["yes", "no", "maybe"]),
  comment: z.string().max(500).optional(),
});

export async function POST(req: Request) {
  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch (err) {
    return NextResponse.json(
      {
        error: "Invalid body",
        details: err instanceof Error ? err.message : String(err),
      },
      { status: 400 },
    );
  }

  try {
    const session = await getOrCreateVoterSession();

    // Confirm transcript exists
    const t = await db.query.transcripts.findFirst({
      where: (t, { eq }) => eq(t.id, body.transcriptId),
    });
    if (!t) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    // One vote per session per transcript — replace if it exists.
    const existing = await db.query.votes.findFirst({
      where: (v, { and, eq }) =>
        and(
          eq(v.transcriptId, body.transcriptId),
          eq(v.voterSession, session),
        ),
    });

    if (existing) {
      await db
        .update(votes)
        .set({ wouldHire: body.wouldHire, comment: body.comment })
        .where(eq(votes.id, existing.id));
    } else {
      await db.insert(votes).values({
        transcriptId: body.transcriptId,
        voterSession: session,
        wouldHire: body.wouldHire,
        comment: body.comment,
      });
    }

    // Compute reveal payload now that the vote landed.
    const allVotes = await db
      .select({ wouldHire: votes.wouldHire })
      .from(votes)
      .where(eq(votes.transcriptId, body.transcriptId));
    const breakdown = {
      yes: allVotes.filter((v) => v.wouldHire === "yes").length,
      no: allVotes.filter((v) => v.wouldHire === "no").length,
      maybe: allVotes.filter((v) => v.wouldHire === "maybe").length,
      total: allVotes.length,
    };

    return NextResponse.json({
      ok: true,
      voteBreakdown: breakdown,
      ai: {
        predictedPerformance: t.predictedPerformance,
        hireRecommendation: t.hireRecommendation,
        confidence: t.confidence,
        reasoning: t.reasoning,
        qualities: t.qualities,
        concerns: t.concerns,
      },
      groundTruth:
        t.source === "seed"
          ? {
              performance: t.groundTruthPerformance,
              biasFlag: t.biasFlag,
              interviewerDecision: t.interviewerDecision,
            }
          : null,
    });
  } catch (err) {
    console.error("[/api/votes] error", err);
    return NextResponse.json(
      { error: "Failed to record vote" },
      { status: 500 },
    );
  }
}
