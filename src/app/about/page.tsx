import Link from "next/link";
import { Section, SectionHeading } from "@/components/ui/section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "About — Interview Lens",
};

export default function AboutPage() {
  return (
    <Section className="py-12 md:py-16">
      <div className="max-w-3xl">
        <Badge tone="accent" className="mb-4">
          About
        </Badge>
        <h1 className="font-display text-4xl md:text-5xl tracking-tight">
          Methodology, privacy, and the open feedback loop.
        </h1>
        <p className="mt-4 text-muted-foreground">
          Interview Lens is a public research demo. It is not a hiring product.
          The point is to make the predictor — and its mistakes —
          inspectable, and to invite reviewers to challenge it.
        </p>
      </div>

      <div className="mt-12 max-w-3xl space-y-12">
        <Block title="How the predictor works">
          <p>
            The model is a prompt-based LLM evaluator. There is no
            fine-tuning, no embedding index, no auxiliary classifier — just a
            careful system instruction, four canonical few-shot examples
            (one high performer, one low, one false negative, one false
            positive), and a structured-output JSON schema enforced by the
            Vercel AI SDK&rsquo;s <code>generateObject</code>.
          </p>
          <p>
            The system prompt names specific signals to weight (owned
            failures, named team members developed, calibrated confidence,
            disagree-and-commit stories) and signals to <em>ignore</em>{" "}
            (non-native English, reserved delivery, industry switching,
            dryness). These last four are the most common sources of
            human bias in interviews.
          </p>
          <p>
            We route requests through Vercel AI Gateway with{" "}
            <code>anthropic/claude-sonnet-4-6</code> as primary and{" "}
            <code>openai/gpt-5</code> as fallback. The gateway gives us
            provider failover, observability, and a single billing surface.
          </p>
        </Block>

        <Block title="The synthetic dataset">
          <p>
            We generated 100 fictional finance leadership interview
            transcripts spanning manager through C-level. Each record has
            metadata (role, seniority, industry, years of experience) and a
            ground-truth 2-year performance rating that does <em>not</em>{" "}
            depend on the synthetic interviewer&rsquo;s decision.
          </p>
          <p>
            Real hiring data has a fundamental problem: you only learn
            outcomes for people you actually hired. Rejections are an
            untestable counterfactual. By generating both the transcript and
            the latent &ldquo;what would have happened&rdquo; outcome, we can
            score the model on the rejected pool too — which is where
            interviewers most often fail.
          </p>
          <p>
            The dataset deliberately contains traps: ~13% false negatives
            (reserved high performers humans would reject) and ~3% false
            positives (charismatic low performers humans would hire). The
            base rate is calibrated to match published research on
            interviewer accuracy.
          </p>
        </Block>

        <Block title="The community loop">
          <p>
            Every visitor who reads a transcript and votes contributes a data
            point. When community votes split closely on a candidate, that
            transcript surfaces in <Link href="/review" className="underline">
              Community Debates
            </Link>{" "}
            for additional review.
          </p>
          <p>
            Disagreements between reviewers and the model are the most
            interesting signal. They tell us either (a) the model is wrong
            and we should adjust the prompt, or (b) the reviewers are
            collectively biased in a way that resembles the original
            synthetic interviewers. Both are useful.
          </p>
          <p>
            User-uploaded transcripts default to private. They are only
            shown in the community pool if the uploader explicitly opts in
            on the analyze form.
          </p>
        </Block>

        <Block title="Privacy">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              No user accounts. Voter sessions are tracked via an anonymous
              HTTP-only cookie that contains a random UUID and nothing else.
            </li>
            <li>
              No PII is collected from uploaded transcripts. Treat the
              upload form like a public paste bin: do not include real
              candidate names, employers, or other identifiers.
            </li>
            <li>
              Uploads are stored privately by default. The opt-in checkbox
              must be toggled to share with the review pool.
            </li>
            <li>
              The Vercel AI Gateway has zero data retention by default and
              does not train on customer prompts. See{" "}
              <a
                href="https://vercel.com/docs/ai-gateway"
                className="underline"
              >
                vercel.com/docs/ai-gateway
              </a>
              .
            </li>
          </ul>
        </Block>

        <Block title="Caveats">
          <p>
            This is a research demo, not a hiring tool. The dataset is
            synthetic. The model&rsquo;s performance was measured on a 20-record
            held-out sample — too small to draw policy conclusions. Even if
            the result generalizes, no hiring decision should be made on
            transcript signal alone. Use it to surface questions, not to
            close them.
          </p>
        </Block>
      </div>

      <div className="mt-12 flex gap-3">
        <Link href="/analyze">
          <Button variant="accent">Try the analyzer →</Button>
        </Link>
        <Link href="/review">
          <Button variant="outline">Review transcripts</Button>
        </Link>
      </div>
    </Section>
  );
}

function Block({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h2 className="font-display text-2xl tracking-tight mb-4">{title}</h2>
      <div className="space-y-3 text-foreground/90 prose-narrow">{children}</div>
    </div>
  );
}
