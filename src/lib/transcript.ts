import type { TranscriptTurn } from "./types";

/**
 * Parse plaintext transcript with one line per turn.
 * Accepts:
 *   "Interviewer: ..." / "Candidate: ..."
 *   "I: ..." / "C: ..."
 * Lines without a recognized prefix are appended to the previous turn.
 */
export function parsePlaintextTranscript(input: string): TranscriptTurn[] {
  const lines = input.split(/\r?\n/);
  const turns: TranscriptTurn[] = [];

  const speakerRegex = /^\s*(interviewer|candidate|i|c)\s*:\s*(.*)$/i;

  for (const raw of lines) {
    const line = raw.replace(/\u2014/g, "—").trimEnd();
    if (!line.trim()) continue;
    const m = line.match(speakerRegex);
    if (m) {
      const tag = m[1].toLowerCase();
      const speaker =
        tag === "interviewer" || tag === "i" ? "interviewer" : "candidate";
      turns.push({ speaker, turn: m[2].trim() });
    } else if (turns.length > 0) {
      turns[turns.length - 1].turn += " " + line.trim();
    }
    // else: leading orphan line — drop
  }
  return turns;
}

export function isJsonTranscript(value: unknown): value is TranscriptTurn[] {
  if (!Array.isArray(value)) return false;
  return value.every(
    (t) =>
      t &&
      typeof t === "object" &&
      (t as TranscriptTurn).speaker &&
      typeof (t as TranscriptTurn).turn === "string" &&
      ((t as TranscriptTurn).speaker === "interviewer" ||
        (t as TranscriptTurn).speaker === "candidate"),
  );
}

/** Pretty-print as `I: ...` / `C: ...` lines. */
export function formatTranscript(turns: TranscriptTurn[]): string {
  return turns
    .map((t) => `${t.speaker === "interviewer" ? "I" : "C"}: ${t.turn}`)
    .join("\n");
}

/** Short excerpt (first candidate utterance, truncated). */
export function transcriptExcerpt(
  turns: TranscriptTurn[],
  maxLen = 220,
): string {
  const firstCandidate = turns.find((t) => t.speaker === "candidate");
  const text =
    firstCandidate?.turn ?? turns[0]?.turn ?? "(no transcript content)";
  return text.length > maxLen ? text.slice(0, maxLen).trimEnd() + "…" : text;
}
