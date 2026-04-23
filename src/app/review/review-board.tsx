"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ReviewModal } from "./review-modal";

type Tab = "top_picks" | "rejections" | "debates";

type CardItem = {
  id: string;
  roleTitle: string;
  seniority: string | null;
  industry: string | null;
  yearsExperience: number | null;
  excerpt: string;
  source: "seed" | "user_upload";
};

const TABS: { id: Tab; label: string; description: string }[] = [
  {
    id: "top_picks",
    label: "AI Top Picks",
    description: "Candidates the model predicts will be high performers.",
  },
  {
    id: "rejections",
    label: "AI's Rejections",
    description: "Candidates the model recommends not to hire.",
  },
  {
    id: "debates",
    label: "Community Debates",
    description: "Transcripts where reviewer votes are split.",
  },
];

export function ReviewBoard() {
  const [tab, setTab] = useState<Tab>("top_picks");
  const [items, setItems] = useState<CardItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetch(`/api/transcripts?tab=${tab}`)
      .then((r) => r.json())
      .then((j) => {
        if (cancelled) return;
        if (j.error) throw new Error(j.error);
        setItems(j.items ?? []);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : String(err));
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [tab]);

  const tabMeta = TABS.find((t) => t.id === tab)!;

  return (
    <>
      <div className="border-b border-border flex flex-wrap gap-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              tab === t.id
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <p className="mt-4 text-sm text-muted-foreground">{tabMeta.description}</p>

      {loading ? (
        <SkeletonGrid />
      ) : error ? (
        <div className="mt-8 rounded-md border border-bad/40 bg-bad-bg/60 p-4 text-sm text-bad">
          Failed to load: {error}
        </div>
      ) : items.length === 0 ? (
        <div className="mt-8 text-sm text-muted-foreground">
          {tab === "debates"
            ? "No split debates yet. Vote on a few candidates to surface disagreements."
            : "No candidates in this view yet."}
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <button
              key={item.id}
              onClick={() => setOpenId(item.id)}
              className="text-left"
            >
              <Card className="h-full hover:border-primary/60 transition-colors">
                <CardHeader>
                  <div className="flex items-center gap-2 flex-wrap mb-2">
                    {item.industry ? (
                      <Badge tone="neutral">{item.industry}</Badge>
                    ) : null}
                    {item.seniority ? (
                      <Badge tone="neutral">
                        {item.seniority.replace("_", " ")}
                      </Badge>
                    ) : null}
                    {item.source === "seed" ? (
                      <Badge tone="accent">seed</Badge>
                    ) : null}
                  </div>
                  <CardTitle className="text-lg">{item.roleTitle}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground line-clamp-4">
                    {item.excerpt}
                  </p>
                  <div className="mt-4 text-xs text-muted-foreground">
                    {item.yearsExperience ?? "?"}y experience
                  </div>
                  <div className="mt-3">
                    <span className="text-sm font-medium text-primary">
                      Read & vote →
                    </span>
                  </div>
                </CardContent>
              </Card>
            </button>
          ))}
        </div>
      )}

      {openId ? (
        <ReviewModal
          transcriptId={openId}
          onClose={() => setOpenId(null)}
        />
      ) : null}
    </>
  );
}

function SkeletonGrid() {
  return (
    <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="h-44 rounded-lg border border-border bg-muted/40 animate-pulse"
        />
      ))}
    </div>
  );
}
