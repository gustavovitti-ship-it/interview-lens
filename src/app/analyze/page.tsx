import { Section } from "@/components/ui/section";
import { AnalyzeForm } from "./analyze-form";
import { Badge } from "@/components/ui/badge";

export const metadata = {
  title: "Analyze a transcript — Interview Lens",
};

export default function AnalyzePage() {
  return (
    <Section className="py-12 md:py-16">
      <div className="max-w-3xl">
        <Badge tone="accent" className="mb-4">
          Analyze
        </Badge>
        <h1 className="font-display text-4xl md:text-5xl tracking-tight">
          Paste a transcript. Get the AI&rsquo;s read.
        </h1>
        <p className="mt-4 text-muted-foreground max-w-2xl">
          The model returns a hire recommendation, predicted 2-year performance
          tier, and the qualities and concerns it pulled from the conversation.
          Typical response time: 5–15 seconds.
        </p>

        <div className="mt-6 rounded-md border border-warn/40 bg-warn-bg/60 p-4 text-sm text-warn">
          <strong>Use synthetic, fictional, or heavily anonymized
          transcripts only.</strong>{" "}
          Don&rsquo;t paste real interviews of identified candidates.
        </div>
      </div>

      <div className="mt-8 max-w-3xl">
        <AnalyzeForm />
      </div>
    </Section>
  );
}
