import {
  pgTable,
  uuid,
  text,
  integer,
  jsonb,
  boolean,
  timestamp,
  index,
} from "drizzle-orm/pg-core";

export type TranscriptTurn = {
  speaker: "interviewer" | "candidate";
  turn: string;
};

export const transcripts = pgTable(
  "transcripts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    source: text("source", { enum: ["seed", "user_upload"] }).notNull(),
    roleTitle: text("role_title").notNull(),
    seniority: text("seniority"),
    industry: text("industry"),
    yearsExperience: integer("years_experience"),
    transcript: jsonb("transcript").$type<TranscriptTurn[]>().notNull(),

    predictedPerformance: text("predicted_performance"), // 'high'|'medium'|'low'
    hireRecommendation: text("hire_recommendation"), // 'yes'|'no'
    confidence: text("confidence"), // 'high'|'medium'|'low'
    reasoning: text("reasoning"),
    qualities: jsonb("qualities").$type<string[]>(),
    concerns: jsonb("concerns").$type<string[]>(),

    groundTruthPerformance: text("ground_truth_performance"),
    biasFlag: text("bias_flag"), // 'false_positive'|'false_negative'|'none'
    interviewerDecision: text("interviewer_decision"), // seed: 'hired'|'rejected'

    sharedPublic: boolean("shared_public").default(false).notNull(),
    softDeleted: boolean("soft_deleted").default(false).notNull(),

    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => ({
    sourceIdx: index("transcripts_source_idx").on(t.source),
    predictedIdx: index("transcripts_predicted_idx").on(t.predictedPerformance),
    sharedIdx: index("transcripts_shared_idx").on(t.sharedPublic),
  }),
);

export const votes = pgTable(
  "votes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    transcriptId: uuid("transcript_id")
      .notNull()
      .references(() => transcripts.id, { onDelete: "cascade" }),
    voterSession: text("voter_session").notNull(),
    wouldHire: text("would_hire").notNull(), // 'yes'|'no'|'maybe'
    comment: text("comment"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => ({
    transcriptIdx: index("votes_transcript_idx").on(t.transcriptId),
    sessionIdx: index("votes_session_idx").on(t.voterSession),
  }),
);

export type Transcript = typeof transcripts.$inferSelect;
export type NewTranscript = typeof transcripts.$inferInsert;
export type Vote = typeof votes.$inferSelect;
export type NewVote = typeof votes.$inferInsert;
