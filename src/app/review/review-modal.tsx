"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { TranscriptTurn } from "@/lib/types";

type Reveal = {
  predictedPerformance: string | null;
  hireRecommendation: string | null;
  confidence: string | null;
  reasoning: string | null;
  qualities: string[] | null;
  concerns: string[] | null;
};

type GroundTruth = {
  performance: string | null;
  biasFlag: string | null;
  interviewerDecision: string | null;
};

type Detail = {
  id: string;
  roleTitle: string;
  seniority: string | null;
  industry: string | null;
  yearsExperience: number | null;
  transcript: TranscriptTurn[];
  source: "seed" | "user_upload";
  myVote: { wouldHire: string; comment: string | null } | null;
  voteBreakdown: { yes: number; no: number; maybe: number; total: number };
  ai: Reveal | null;
  groundTruth: GroundTruth | null;
};

export function ReviewModal({
  transcriptId,
  onClose,
}: {
  transcriptId: string;
  onClose: () => void;
}) {
  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [comment, setComment] = useState("");

  useEffect(() => {
    fetch(`/api/transcripts/${transcriptId}`)
      .then((r) => r.json())
      .then((j) => {
        if (j.error) throw new Error(j.error);
        setDetail(j);
        if (j.myVote?.comment) setComment(j.myVote.comment);
      })
      .catch((err) => setError(err.message ?? String(err)));
  }, [transcriptId]);

  // ESC closes
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function vote(wouldHire: "yes" | "no" | "maybe") {
    if (!detail) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/votes", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          transcriptId,
          wouldHire,
          comment: comment.trim() || undefined,
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error || "Vote failed");
      const j = await res.json();
      setDetail({
        ...detail,
        myVote: { wouldHire, comment: comment.trim() || null },
        voteBreakdown: j.voteBreakdown,
        ai: j.ai,
        groundTruth: j.groundTruth,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-stretch justify-center bg-black/40 backdrop-blur-sm overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-background border-l border-r border-border my-0 md:my-6 md:rounded-lg md:border min-h-screen md:min-h-0"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between bg-background/95 backdrop-blur px-6 py-3 border-b border-border">
          <span className="text-sm text-muted-foreground">
            Reading transcript
          </span>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Close ✕
          </Button>
        </div>

        {error ? (
          <div className="m-6 rounded-md border border-bad/40 bg-bad-bg/60 p-4 text-sm text-bad">
            {error}
          </div>
        ) : !detail ? (
          <div className="p-12 text-center text-muted-foreground">Loading…</div>
        ) : (
          <div className="p-6 space-y-6">
            <header>
              <div className="flex flex-wrap gap-2 mb-2">
                {detail.industry ? <Badge>{detail.industry}</Badge> : null}
                {detail.seniority ? (
                  <Badge>{detail.seniority.replace("_", " ")}</Badge>
                ) : null}
                {detail.source === "seed" ? (
                  <Badge tone="accent">seed</Badge>
                ) : null}
              </div>
              <h2 className="font-display text-2xl tracking-tight">
                {detail.roleTitle}
              </h2>
              <p className="text-sm text-muted-foreground mt-1">
                {detail.yearsExperience ?? "?"}y experience
              </p>
            </header>

            <TranscriptView turns={detail.transcript} />

            {!detail.ai ? (
              <VoteWidget
                onVote={vote}
                comment={comment}
                onComment={setComment}
                submitting={submitting}
              />
            ) : (
              <RevealView detail={detail} />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function TranscriptView({ turns }: { turns: TranscriptTurn[] }) {
  return (
    <div className="rounded-md border border-border bg-muted/30 p-5 space-y-3 max-h-[55vh] overflow-y-auto">
      {turns.map((t, i) => (
        <p key={i} className="text-sm leading-relaxed">
          <span
            className={`inline-block w-2 mr-3 ${
              t.speaker === "interviewer" ? "text-muted-foreground" : "text-primary"
            }`}
          >
            {t.speaker === "interviewer" ? "I" : "C"}
          </span>
          <span
            className={
              t.speaker === "interviewer"
                ? "text-muted-foreground"
                : "text-foreground"
            }
          >
            {t.turn}
          </span>
        </p>
      ))}
    </div>
  );
}

function VoteWidget({
  onVote,
  comment,
  onComment,
  submitting,
}: {
  onVote: (v: "yes" | "no" | "maybe") => void;
  comment: string;
  onComment: (s: string) => void;
  submitting: boolean;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Would you hire?</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Button
            variant="outline"
            disabled={submitting}
            onClick={() => onVote("yes")}
            className="h-12 hover:bg-good-bg hover:text-good hover:border-good/50"
          >
            ✓ Would hire
          </Button>
          <Button
            variant="outline"
            disabled={submitting}
            onClick={() => onVote("maybe")}
            className="h-12 hover:bg-warn-bg hover:text-warn hover:border-warn/50"
          >
            ? Not sure
          </Button>
          <Button
            variant="outline"
            disabled={submitting}
            onClick={() => onVote("no")}
            className="h-12 hover:bg-bad-bg hover:text-bad hover:border-bad/50"
          >
            ✕ Would not hire
          </Button>
        </div>
        <textarea
          rows={3}
          placeholder="Optional — what tipped you?"
          value={comment}
          onChange={(e) => onComment(e.target.value)}
          className="mt-4 block w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent/50"
        />
        <p className="mt-3 text-xs text-muted-foreground">
          AI verdict and outcome are hidden until you vote. You can change your
          vote later — it just updates.
        </p>
      </CardContent>
    </Card>
  );
}

function RevealView({ detail }: { detail: Detail }) {
  const ai = detail.ai!;
  const my = detail.myVote!;
  const breakdown = detail.voteBreakdown;
  const totalDecisive = breakdown.yes + breakdown.no;
  const yesPct = totalDecisive > 0 ? breakdown.yes / totalDecisive : 0;

  const aiSaysYes = ai.hireRecommendation === "yes";
  const myYes = my.wouldHire === "yes";
  const agreesWithAI = my.wouldHire !== "maybe" && myYes === aiSaysYes;

  const verdictTone =
    ai.hireRecommendation === "yes"
      ? ai.predictedPerformance === "high"
        ? ("good" as const)
        : ("warn" as const)
      : ("bad" as const);

  const verdictLabel =
    ai.hireRecommendation === "yes"
      ? ai.predictedPerformance === "high"
        ? "Recommend hire"
        : "Medium — proceed with caveats"
      : "Do not recommend hire";

  const gt = detail.groundTruth;

  return (
    <div className="space-y-5">
      <Card className={agreesWithAI ? "border-good/50" : "border-warn/50"}>
        <CardHeader>
          <Badge tone={agreesWithAI ? "good" : "warn"}>
            {agreesWithAI
              ? "You agree with the AI"
              : my.wouldHire === "maybe"
                ? "You hedged"
                : "You disagree with the AI"}
          </Badge>
          <CardTitle className="mt-3 text-xl">
            AI verdict:{" "}
            <span className="capitalize">{verdictLabel}</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-sm text-muted-foreground mb-3">
            Predicted performance:{" "}
            <span className="font-medium text-foreground capitalize">
              {ai.predictedPerformance}
            </span>{" "}
            · {ai.confidence} confidence
          </div>
          <p className="text-sm text-foreground/90">{ai.reasoning}</p>

          <div className="grid gap-4 md:grid-cols-2 mt-5">
            <div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">
                Qualities
              </div>
              <ul className="space-y-1.5 text-sm">
                {(ai.qualities ?? []).length === 0 ? (
                  <li className="text-muted-foreground">None highlighted.</li>
                ) : (
                  (ai.qualities ?? []).map((q, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="text-good">✓</span>
                      <span>{q}</span>
                    </li>
                  ))
                )}
              </ul>
            </div>
            <div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">
                Concerns
              </div>
              <ul className="space-y-1.5 text-sm">
                {(ai.concerns ?? []).length === 0 ? (
                  <li className="text-muted-foreground">None flagged.</li>
                ) : (
                  (ai.concerns ?? []).map((c, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="text-bad">!</span>
                      <span>{c}</span>
                    </li>
                  ))
                )}
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Community breakdown */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Community vote</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-sm text-muted-foreground mb-3">
            {breakdown.total} {breakdown.total === 1 ? "vote" : "votes"} so far
            {totalDecisive > 0 ? (
              <>
                {" "}
                · {Math.round(yesPct * 100)}% would hire
              </>
            ) : null}
          </div>
          <div className="h-2 rounded-full bg-muted overflow-hidden flex">
            <div
              className="bg-good h-full"
              style={{
                width: `${(breakdown.yes / Math.max(1, breakdown.total)) * 100}%`,
              }}
            />
            <div
              className="bg-warn h-full"
              style={{
                width: `${(breakdown.maybe / Math.max(1, breakdown.total)) * 100}%`,
              }}
            />
            <div
              className="bg-bad h-full"
              style={{
                width: `${(breakdown.no / Math.max(1, breakdown.total)) * 100}%`,
              }}
            />
          </div>
          <div className="mt-2 flex justify-between text-xs text-muted-foreground">
            <span>{breakdown.yes} hire</span>
            <span>{breakdown.maybe} unsure</span>
            <span>{breakdown.no} no</span>
          </div>
        </CardContent>
      </Card>

      {/* Ground truth (seed only) */}
      {gt ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Actual 2-year outcome</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm">
              <div>
                Ground-truth performance:{" "}
                <span className="font-medium capitalize">{gt.performance}</span>
              </div>
              {gt.interviewerDecision ? (
                <div className="text-muted-foreground">
                  Original interviewer decision:{" "}
                  <span className="capitalize">{gt.interviewerDecision}</span>
                </div>
              ) : null}
              {gt.biasFlag && gt.biasFlag !== "none" ? (
                <div>
                  <Badge tone={gt.biasFlag === "false_negative" ? "good" : "bad"}>
                    {gt.biasFlag.replace("_", " ")} — humans got this wrong
                  </Badge>
                </div>
              ) : null}
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
