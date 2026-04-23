import { Section } from "@/components/ui/section";
import { Badge } from "@/components/ui/badge";
import { ReviewBoard } from "./review-board";

export const metadata = {
  title: "Review the AI's top picks — Interview Lens",
};

export default function ReviewPage() {
  return (
    <Section className="py-12 md:py-16">
      <div className="max-w-3xl">
        <Badge tone="accent" className="mb-4">
          Review
        </Badge>
        <h1 className="font-display text-4xl md:text-5xl tracking-tight">
          Would you hire these candidates?
        </h1>
        <p className="mt-4 text-muted-foreground max-w-2xl">
          Vote before seeing the AI&rsquo;s verdict. For seed records, the
          actual 2-year outcome is revealed too. Where you and the model
          disagree, we surface it for review.
        </p>
      </div>

      <div className="mt-8">
        <ReviewBoard />
      </div>
    </Section>
  );
}
