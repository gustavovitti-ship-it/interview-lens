import Link from "next/link";
import { Section, SectionHeading } from "@/components/ui/section";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="border-b border-border">
        <div className="mx-auto max-w-6xl px-6 pt-16 pb-12 md:pt-24 md:pb-20">
          <Badge tone="accent" className="mb-5">
            A research demo
          </Badge>
          <h1 className="font-display text-4xl md:text-6xl tracking-tight leading-[1.05] max-w-4xl">
            Can AI predict hiring outcomes better than interviewers?
          </h1>
          <p className="mt-2 font-display text-4xl md:text-6xl tracking-tight leading-[1.05] text-primary">
            We tested it.
          </p>
          <p className="mt-6 max-w-2xl text-lg text-muted-foreground">
            We built 100 synthetic finance leadership interviews with known
            2-year outcomes. Then we asked an LLM to predict performance from
            the transcript alone — and compared it to what real interviewers
            decided.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <Link href="/analyze">
              <Button size="lg" variant="accent">
                Analyze a transcript →
              </Button>
            </Link>
            <Link href="/review">
              <Button size="lg" variant="outline">
                Review the AI&rsquo;s top picks
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Stats */}
      <Section className="pt-12 pb-2">
        <div className="grid gap-4 md:grid-cols-3">
          <StatCard
            stat="95%"
            label="performance prediction accuracy"
            sub="On a held-out test set of 20 interviews."
          />
          <StatCard
            stat="80% vs 50%"
            label="hire decisions correct"
            sub="LLM beat the original human interviewers 4 out of 5 times."
            highlight
          />
          <StatCard
            stat="4 / 4"
            label="hiring mistakes caught"
            sub="Every false positive and false negative the humans missed, the model flagged."
          />
        </div>
      </Section>

      {/* Explanation */}
      <Section className="py-12">
        <SectionHeading
          eyebrow="The experiment"
          title="A controlled environment with known answers."
          description="Real hiring data is messy: outcomes are confounded by selection, role fit, and luck. So we built a closed loop instead."
        />
        <div className="prose-narrow space-y-4 text-foreground/90">
          <p>
            We generated 100 finance leadership interview transcripts spanning
            manager through C-level. Each candidate has a ground-truth
            performance rating two years after a hypothetical hire date —
            something you almost never get in real life.
          </p>
          <p>
            Crucially, the dataset includes deliberate <strong>traps</strong>:
            charismatic underperformers and reserved high-performers, plus
            reasonable-looking surface signals (verbosity, pedigree, accent)
            that don&rsquo;t actually predict outcomes. The original synthetic
            &ldquo;interviewer decisions&rdquo; reflect realistic human biases.
          </p>
          <p>
            We held out 20 interviews and asked an LLM to predict, from the
            transcript alone, both performance tier and hire/no-hire. The model
            had no metadata, no industry hints, just the words.
          </p>
          <p>
            On that held-out set, the model called performance correctly 19
            times out of 20 and beat the synthetic interviewers&rsquo; hire
            decisions 80% to 50%. More importantly, it caught every
            misclassification the humans made — both the polished hires who
            would have underperformed and the quiet rejects who would have
            excelled.
          </p>
        </div>
      </Section>

      {/* Case studies */}
      <Section className="py-12">
        <SectionHeading
          eyebrow="The cases that changed our minds"
          title="Two interviews where humans and AI disagreed — and AI was right."
        />
        <div className="grid gap-6 md:grid-cols-2">
          <CaseCard
            tone="bad"
            tag="False negative — human rejection"
            title="Kenji"
            role="Senior FP&A Manager, Clinical Operations"
            verdict="Rejected by the panel for ‘low energy, not commercial enough.’"
            outcome="Counterfactual 2-year rating: HIGH performer."
            quote="Owns specific failures with structural changes. Develops named team members. Asks sharp questions. The reserved delivery hid the substance — exactly the trap."
          />
          <CaseCard
            tone="warn"
            tag="False positive — human hire"
            title="Thompson"
            role="Director of Strategic Finance, Media"
            verdict="Hired for charisma, pedigree, and ‘executive presence.’"
            outcome="2-year rating: LOW performer."
            quote="Vague when probed for specifics. Couldn’t name a real failure. Closing question was about title and reporting line. Polish substituted for evidence."
          />
        </div>
      </Section>

      {/* CTA strip */}
      <Section className="pb-20">
        <div className="rounded-xl border border-border bg-accent text-accent-foreground p-8 md:p-12">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="max-w-xl">
              <h3 className="font-display text-2xl md:text-3xl tracking-tight">
                Try it yourself.
              </h3>
              <p className="mt-2 text-accent-foreground/80">
                Paste a transcript and get the AI&rsquo;s read in seconds. Or
                vote on the model&rsquo;s top picks before seeing its verdict —
                disagreements help us improve the predictor.
              </p>
            </div>
            <div className="flex gap-3">
              <Link href="/analyze">
                <Button size="lg" variant="accent">
                  Analyze
                </Button>
              </Link>
              <Link href="/review">
                <Button
                  size="lg"
                  variant="outline"
                  className="bg-transparent text-accent-foreground border-accent-foreground/30 hover:bg-accent-foreground/10"
                >
                  Review
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </Section>
    </>
  );
}

function StatCard({
  stat,
  label,
  sub,
  highlight,
}: {
  stat: string;
  label: string;
  sub: string;
  highlight?: boolean;
}) {
  return (
    <Card
      className={
        highlight
          ? "bg-accent text-accent-foreground border-accent"
          : undefined
      }
    >
      <CardContent className="p-6">
        <div className="font-display text-4xl md:text-5xl tracking-tight">
          {stat}
        </div>
        <div className="mt-2 text-sm font-medium">{label}</div>
        <div
          className={`mt-3 text-sm ${
            highlight ? "text-accent-foreground/70" : "text-muted-foreground"
          }`}
        >
          {sub}
        </div>
      </CardContent>
    </Card>
  );
}

function CaseCard({
  tone,
  tag,
  title,
  role,
  verdict,
  outcome,
  quote,
}: {
  tone: "good" | "warn" | "bad";
  tag: string;
  title: string;
  role: string;
  verdict: string;
  outcome: string;
  quote: string;
}) {
  return (
    <Card>
      <CardHeader>
        <Badge tone={tone}>{tag}</Badge>
        <CardTitle className="mt-3 text-2xl">
          {title}
          <span className="block text-sm font-sans text-muted-foreground mt-1">
            {role}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm">
          <span className="text-muted-foreground">Human verdict — </span>
          {verdict}
        </p>
        <p className="mt-2 text-sm">
          <span className="text-muted-foreground">Actual outcome — </span>
          <span className="font-medium">{outcome}</span>
        </p>
        <blockquote className="mt-4 border-l-2 border-primary pl-4 text-sm italic text-foreground/85">
          {quote}
        </blockquote>
      </CardContent>
    </Card>
  );
}
