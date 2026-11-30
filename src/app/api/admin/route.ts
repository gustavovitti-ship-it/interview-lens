import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { transcripts } from "@/lib/db/schema";

export const runtime = "nodejs";

const Body = z.object({
  password: z.string(),
  action: z.literal("soft_delete"),
  transcriptId: z.string().uuid(),
});

export async function POST(req: Request) {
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
