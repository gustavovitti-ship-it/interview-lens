import { cookies } from "next/headers";
import { randomUUID } from "node:crypto";

const COOKIE_NAME = "il_voter";
const ONE_YEAR = 60 * 60 * 24 * 365;

/**
 * Read or mint an anonymous voter session id stored in an HTTP-only cookie.
 * Used to attribute votes without user accounts.
 */
export async function getOrCreateVoterSession(): Promise<string> {
  const jar = await cookies();
  const existing = jar.get(COOKIE_NAME);
  if (existing?.value) return existing.value;

  const id = randomUUID();
  jar.set(COOKIE_NAME, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ONE_YEAR,
  });
  return id;
}

/** Read-only — returns null if no session yet (don't mint on read paths). */
export async function getVoterSession(): Promise<string | null> {
  const jar = await cookies();
  return jar.get(COOKIE_NAME)?.value ?? null;
}
