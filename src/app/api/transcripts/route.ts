import { NextResponse } from "next/server";
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { transcripts, votes } from "@/lib/db/schema";
import { transcriptExcerpt } from "@/lib/transcript";

export const runtime = "nodejs";

type Tab = "top_picks" | "rejections" | "debates";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const tab = (url.searchParams.get("tab") ?? "top_picks") as Tab;
  const limit = Math.min(50, Number(url.searchParams.get("limit") ?? "30"));

  try {
    if (tab === "debates") {
      // Transcripts where votes are split (yes/no within 30 percentage points
      // and at least 4 votes total).
      const stats = await db
        .select({
          transcriptId: votes.transcriptId,
          total: sql<number>`count(*)::int`,
          yes: sql<number>`sum(case when ${votes.wouldHire} = 'yes' then 1 else 0 end)::int`,
          no: sql<number>`sum(case when ${votes.wouldHire} = 'no' then 1 else 0 end)::int`,
        })
        .from(votes)
        .groupBy(votes.transcriptId)
        .having(sql`count(*) >= 4`);

      const debatedIds = stats
        .filter((s) => {
          const total = Number(s.total);
          if (total < 4) return false;
          const yesPct = Number(s.yes) / total;
          return yesPct > 0.3 && yesPct < 0.7;
        })
        .map((s) => s.transcriptId);

      if (debatedIds.length === 0) {
        return NextResponse.json({ items: [], tab });
      }

      const rows = await db.query.transcripts.findMany({
        where: (t, { inArray, eq, and }) =>
          and(
            inArray(t.id, debatedIds as string[]),
            eq(t.softDeleted, false),
            eq(t.sharedPublic, true),
          ),
        limit,
        orderBy: (t, { desc }) => desc(t.createdAt),
      });

      return NextResponse.json({
        tab,
        items: rows.map(toCard),
      });
    }

    const wantedPerf = tab === "rejections" ? "low" : "high";
    const rows = await db
      .select()
      .from(transcripts)
      .where(
        and(
          eq(transcripts.softDeleted, false),
          eq(transcripts.sharedPublic, true),
          eq(transcripts.predictedPerformance, wantedPerf),
        ),
      )
      .orderBy(desc(transcripts.createdAt))
      .limit(limit);

    return NextResponse.json({
      tab,
      items: rows.map(toCard),
    });
  } catch (err) {
    console.error("[/api/transcripts] error", err);
    return NextResponse.json(
      { error: "Failed to load transcripts" },
      { status: 500 },
    );
  }
}

function toCard(row: typeof transcripts.$inferSelect) {
  return {
    id: row.id,
    roleTitle: row.roleTitle,
    seniority: row.seniority,
    industry: row.industry,
    yearsExperience: row.yearsExperience,
    excerpt: transcriptExcerpt(row.transcript),
    source: row.source,
    // AI verdict, ground truth, AND biasFlag deliberately omitted from the
    // list response. biasFlag reveals whether a case is a false_positive /
    // false_negative, which spoils the blind-voting mechanic on /review.
    // Ground truth is only exposed via /api/transcripts/[id] after the user
    // has voted (and via /api/votes response).
  };
}
