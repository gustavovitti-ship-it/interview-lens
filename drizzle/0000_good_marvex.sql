CREATE TABLE "transcripts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source" text NOT NULL,
	"role_title" text NOT NULL,
	"seniority" text,
	"industry" text,
	"years_experience" integer,
	"transcript" jsonb NOT NULL,
	"predicted_performance" text,
	"hire_recommendation" text,
	"confidence" text,
	"reasoning" text,
	"qualities" jsonb,
	"concerns" jsonb,
	"ground_truth_performance" text,
	"bias_flag" text,
	"interviewer_decision" text,
	"shared_public" boolean DEFAULT false NOT NULL,
	"soft_deleted" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "votes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"transcript_id" uuid NOT NULL,
	"voter_session" text NOT NULL,
	"would_hire" text NOT NULL,
	"comment" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "votes" ADD CONSTRAINT "votes_transcript_id_transcripts_id_fk" FOREIGN KEY ("transcript_id") REFERENCES "public"."transcripts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "transcripts_source_idx" ON "transcripts" USING btree ("source");--> statement-breakpoint
CREATE INDEX "transcripts_predicted_idx" ON "transcripts" USING btree ("predicted_performance");--> statement-breakpoint
CREATE INDEX "transcripts_shared_idx" ON "transcripts" USING btree ("shared_public");--> statement-breakpoint
CREATE INDEX "votes_transcript_idx" ON "votes" USING btree ("transcript_id");--> statement-breakpoint
CREATE INDEX "votes_session_idx" ON "votes" USING btree ("voter_session");