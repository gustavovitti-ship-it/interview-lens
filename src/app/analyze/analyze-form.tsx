"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  parsePlaintextTranscript,
  isJsonTranscript,
} from "@/lib/transcript";
import type {
  AnalysisResult,
  CandidateMetadata,
  TranscriptTurn,
} from "@/lib/types";

const SAMPLE = `Interviewer: Tell me about a forecast call you got wrong.
Candidate: Q4 2021. We'd launched a new pricing tier mid-quarter. I built the forecast assuming attach rate would ramp linearly based on beta data. It didn't. Enterprise AEs positioned the new tier as a replacement, not an upgrade, so it cannibalized existing revenue. We missed plan by 8% on ARR.
Interviewer: What did you do?
Candidate: Owned it in the board pre-read. Wrote the post-mortem myself. Two changes stuck. Any pricing change now triggers a mandatory 30-day observation window before I re-baseline — I don't trust beta data on commercial behavior. And I built a cannibalization lens into the model that I didn't have before.`;

type State =
  | { kind: "idle" }
  | { kind: "submitting" }
  | { kind: "result"; result: AnalysisResult; metadata: CandidateMetadata }
  | { kind: "error"; message: string };

export function AnalyzeForm() {
  const [state, setState] = useState<State>({ kind: "idle" });
  const [input, setInput] = useState("");
  const [meta, setMeta] = useState<CandidateMetadata>({
    roleTitle: "",
    seniority: "director",
    industry: "",
    yearsExperience: 10,
  });
  const [shareOptIn, setShareOptIn] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState({ kind: "submitting" });

    let transcript: TranscriptTurn[];
    try {
      const trimmed = input.trim();
      if (!trimmed) throw new Error("Transcript is empty.");
      // Try JSON first, fall back to plaintext parse.
      if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
        const parsed = JSON.parse(trimmed);
        const arr = Array.isArray(parsed) ? parsed : parsed.transcript;
        if (!isJsonTranscript(arr)) {
          throw new Error(
            "JSON must be an array of { speaker, turn } objects.",
          );
        }
        transcript = arr;
      } else {
        transcript = parsePlaintextTranscript(trimmed);
        if (transcript.length < 2) {
          throw new Error(
            "Couldn't parse transcript. Use one line per turn, prefixed with 'Interviewer:' or 'Candidate:'.",
          );
        }
      }
    } catch (err) {
      setState({
        kind: "error",
        message: err instanceof Error ? err.message : String(err),
      });
      return;
    }

    if (!meta.roleTitle.trim()) {
      setState({ kind: "error", message: "Role title is required." });
      return;
    }

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          metadata: meta,
          transcript,
          sharedPublic: shareOptIn,
        }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error || `Server returned ${res.status}`);
      }
      const json = await res.json();
      setState({ kind: "result", result: json.result, metadata: meta });
    } catch (err) {
      setState({
        kind: "error",
        message: err instanceof Error ? err.message : String(err),
      });
    }
  }

  function reset() {
    setState({ kind: "idle" });
    setInput("");
  }

  if (state.kind === "result") {
    return (
      <ResultView
        result={state.result}
        metadata={state.metadata}
        onReset={reset}
      />
    );
  }

  const submitting = state.kind === "submitting";

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="Role title">
          <input
            type="text"
            required
            placeholder="e.g. VP Finance"
            value={meta.roleTitle}
            onChange={(e) => setMeta({ ...meta, roleTitle: e.target.value })}
            className={inputCls}
          />
        </Field>
        <Field label="Seniority">
          <select
            value={meta.seniority}
            onChange={(e) => setMeta({ ...meta, seniority: e.target.value })}
            className={inputCls}
          >
            <option value="manager">Manager</option>
            <option value="senior_manager">Senior Manager</option>
            <option value="director">Director</option>
            <option value="vp">VP</option>
            <option value="c_level">C-level</option>
          </select>
        </Field>
        <Field label="Industry">
          <input
            type="text"
            placeholder="e.g. tech, healthcare, media"
            value={meta.industry}
            onChange={(e) => setMeta({ ...meta, industry: e.target.value })}
            className={inputCls}
          />
        </Field>
        <Field label="Years experience">
          <input
            type="number"
            min={0}
            max={60}
            value={meta.yearsExperience ?? ""}
            onChange={(e) =>
              setMeta({
                ...meta,
                yearsExperience: e.target.value
                  ? Number(e.target.value)
                  : undefined,
              })
            }
            className={inputCls}
          />
        </Field>
      </div>

      <Field label="Transcript">
        <textarea
          required
          rows={14}
          placeholder={
            "One line per turn:\nInterviewer: ...\nCandidate: ...\n\nOr paste a JSON array of { speaker, turn } objects."
          }
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className={`${inputCls} font-mono text-sm leading-relaxed`}
        />
        <div className="mt-2 flex flex-wrap gap-3 items-center">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setInput(SAMPLE)}
          >
            Insert example
          </Button>
          <FileUploadButton
            onLoad={(text) => setInput(text)}
            disabled={submitting}
          />
          <span className="text-xs text-muted-foreground">
            Plaintext or JSON (.json / .jsonl). Files are processed locally
            until you submit.
          </span>
        </div>
      </Field>

      <label className="flex items-start gap-3 text-sm">
        <input
          type="checkbox"
          checked={shareOptIn}
          onChange={(e) => setShareOptIn(e.target.checked)}
          className="mt-1"
        />
        <span>
          Make this transcript available for community review (anonymized — no
          identity fields are collected).
        </span>
      </label>

      {state.kind === "error" ? (
        <div className="rounded-md border border-bad/40 bg-bad-bg/60 p-3 text-sm text-bad">
          {state.message}
        </div>
      ) : null}

      <div className="flex gap-3">
        <Button type="submit" variant="accent" size="lg" disabled={submitting}>
          {submitting ? "Analyzing…" : "Analyze transcript"}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={reset}
          disabled={submitting}
        >
          Clear
        </Button>
      </div>
    </form>
  );
}

const inputCls =
  "block w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent/50 placeholder:text-muted-foreground/70";

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="block text-sm font-medium mb-1.5">{label}</span>
      {children}
    </label>
  );
}

function FileUploadButton({
  onLoad,
  disabled,
}: {
  onLoad: (text: string) => void;
  disabled?: boolean;
}) {
  return (
    <label
      className={`text-sm underline underline-offset-4 text-muted-foreground hover:text-foreground cursor-pointer ${
        disabled ? "opacity-50 pointer-events-none" : ""
      }`}
    >
      Upload file
      <input
        type="file"
        accept=".json,.jsonl,.txt"
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          const text = await file.text();
          onLoad(text);
          e.target.value = "";
        }}
      />
    </label>
  );
}

function ResultView({
  result,
  metadata,
  onReset,
}: {
  result: AnalysisResult;
  metadata: CandidateMetadata;
  onReset: () => void;
}) {
  const verdict =
    result.hireRecommendation === "yes"
      ? result.predictedPerformance === "high"
        ? { tone: "good" as const, label: "Recommend hire" }
        : { tone: "warn" as const, label: "Medium — proceed with caveats" }
      : { tone: "bad" as const, label: "Do not recommend hire" };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <Badge tone={verdict.tone}>{verdict.label}</Badge>
          <CardTitle className="mt-3">
            Predicted 2-year performance:{" "}
            <span className="capitalize">{result.predictedPerformance}</span>
            <span className="ml-2 text-sm font-normal text-muted-foreground">
              ({result.confidence} confidence)
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-sm text-muted-foreground mb-4">
            {metadata.roleTitle}
            {metadata.seniority ? ` · ${metadata.seniority.replace("_", " ")}` : ""}
            {metadata.industry ? ` · ${metadata.industry}` : ""}
            {metadata.yearsExperience
              ? ` · ${metadata.yearsExperience}y experience`
              : ""}
          </div>
          <p className="text-foreground/90 leading-relaxed">
            {result.reasoning}
          </p>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Qualities observed</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {result.qualities.length === 0 ? (
                <li className="text-sm text-muted-foreground">
                  None highlighted by the model.
                </li>
              ) : (
                result.qualities.map((q, i) => (
                  <li key={i} className="text-sm flex gap-2">
                    <span className="text-good mt-1">✓</span>
                    <span>{q}</span>
                  </li>
                ))
              )}
            </ul>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Concerns</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {result.concerns.length === 0 ? (
                <li className="text-sm text-muted-foreground">
                  No concerns flagged.
                </li>
              ) : (
                result.concerns.map((c, i) => (
                  <li key={i} className="text-sm flex gap-2">
                    <span className="text-bad mt-1">!</span>
                    <span>{c}</span>
                  </li>
                ))
              )}
            </ul>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap gap-3 pt-2">
        <Button variant="accent" onClick={onReset}>
          Start over
        </Button>
        <Link href="/review">
          <Button variant="outline">Review other candidates →</Button>
        </Link>
      </div>
    </div>
  );
}
