import { NextResponse } from "next/server";
import { z } from "zod";
import { analyzeTranscript } from "@/lib/predictor";
import { db } from "@/lib/db/client";
import { transcripts } from "@/lib/db/schema";
import { clientIp, rateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";
export const maxDuration = 60;

const ANALYZE_LIMIT = 10;
const ANALYZE_WINDOW_MS = 60 * 60 * 1000; // 1 hour

const TurnSchema = z.object({
  speaker: z.enum(["interviewer", "candidate"]),
  turn: z.string().min(1),
});

const Body = z.object({
  metadata: z.object({
    roleTitle: z.string().min(2).max(200),
    seniority: z.string().max(60).optional(),
    industry: z.string().max(120).optional(),
    yearsExperience: z.number().int().min(0).max(60).optional(),
  }),
  transcript: z.array(TurnSchema).min(2).max(200),
  sharedPublic: z.boolean().optional().default(false),
});

export async function POST(req: Request) {
  const ip = clientIp(req);
  const rl = rateLimit(`analyze:${ip}`, {
    limit: ANALYZE_LIMIT,
    windowMs: ANALYZE_WINDOW_MS,
  });
  if (!rl.ok) {
    const retryAfter = Math.max(1, Math.ceil((rl.resetAt - Date.now()) / 1000));
    return NextResponse.json(
      {
        error: "Rate limit exceeded",
        message: `Too many analyses. Try again in ${Math.ceil(retryAfter / 60)} minute(s).`,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfter),
          "X-RateLimit-Limit": String(rl.limit),
          "X-RateLimit-Remaining": "0",
          "X-RateLimit-Reset": String(Math.ceil(rl.resetAt / 1000)),
        },
      },
    );
  }

  let body: z.infer<typeof Body>;
  try {
    const json = await req.json();
    body = Body.parse(json);
  } catch (err) {
    console.warn("[/api/analyze] invalid body:", err);
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 },
    );
  }

  let result;
  try {
    result = await analyzeTranscript(body.metadata, body.transcript);
  } catch (err) {
    console.error("[/api/analyze] LLM failure", err);
    return NextResponse.json(
      { error: "LLM analysis failed" },
      { status: 502 },
    );
  }

  // Persist (best-effort — don't fail the user request if DB is down).
  let savedId: string | null = null;
  try {
    const [row] = await db
      .insert(transcripts)
      .values({
        source: "user_upload",
        roleTitle: body.metadata.roleTitle,
        seniority: body.metadata.seniority,
        industry: body.metadata.industry,
        yearsExperience: body.metadata.yearsExperience,
        transcript: body.transcript,
        predictedPerformance: result.predictedPerformance,
        hireRecommendation: result.hireRecommendation,
        confidence: result.confidence,
        reasoning: result.reasoning,
        qualities: result.qualities,
        concerns: result.concerns,
        sharedPublic: body.sharedPublic,
      })
      .returning({ id: transcripts.id });
    savedId = row?.id ?? null;
  } catch (err) {
    console.warn("[/api/analyze] DB persist skipped:", err);
  }

  return NextResponse.json({
    id: savedId,
    metadata: body.metadata,
    result,
  });
}
