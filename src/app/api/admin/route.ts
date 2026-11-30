import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { transcripts } from "@/lib/db/schema";
import { clientIp, rateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";

const ADMIN_LIMIT = 10;
const ADMIN_WINDOW_MS = 15 * 60 * 1000;

const Body = z.object({
  password: z.string(),
  action: z.literal("soft_delete"),
  transcriptId: z.string().uuid(),
});

export async function POST(req: Request) {
  const rl = rateLimit(`admin:${clientIp(req)}`, {
    limit: ADMIN_LIMIT,
    windowMs: ADMIN_WINDOW_MS,
  });
  if (!rl.ok) {
    const retryAfter = Math.max(1, Math.ceil((rl.resetAt - Date.now()) / 1000));
    return NextResponse.json(
      { error: "Too many attempts" },
      { status: 429, headers: { "Retry-After": String(retryAfter) } },
    );
  }

  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch (err) {
    console.warn("[/api/admin] invalid body:", err);
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || body.password !== expected) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    await db
      .update(transcripts)
      .set({ softDeleted: true })
      .where(eq(transcripts.id, body.transcriptId));
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[/api/admin] error", err);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
