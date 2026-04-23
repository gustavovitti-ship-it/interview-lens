# Interview Lens

A public web app that demonstrates AI-powered interview transcript analysis on a synthetic finance leadership dataset, plus a community feedback loop for human-vs-AI calibration.

> **Headline result (n=20 held-out):** the LLM predicted 2-year performance correctly 95% of the time and beat the synthetic interviewers' hire decisions 80% to 50% — catching 4/4 of the misclassifications.

---

## Architecture

```
┌──────────────────────────────────────────────────────────────┐
│  Next.js 16 App Router (TypeScript, Tailwind v4, shadcn)     │
│                                                              │
│   /              landing — hero, stats, case studies         │
│   /analyze      upload form → /api/analyze → result view     │
│   /review       browse seed + opted-in user uploads, vote    │
│   /about        methodology + privacy                        │
│                                                              │
│   /api/analyze         POST  → AI Gateway → Drizzle insert   │
│   /api/transcripts     GET   list (top_picks|rejections|     │
│                              debates)                        │
│   /api/transcripts/:id GET   detail (AI hidden until vote)   │
│   /api/votes           POST  record vote, return reveal      │
│   /api/stats           GET   landing-page numbers (cached)   │
│   /api/admin           POST  soft-delete (env-protected)     │
└──────────────────────────────────────────────────────────────┘
                  │                            │
                  ▼                            ▼
        ┌──────────────────┐        ┌──────────────────────┐
        │ Vercel AI Gateway│        │  Neon Postgres       │
        │  primary:        │        │  (Vercel Marketplace)│
        │   anthropic/     │        │  + Drizzle ORM       │
        │   claude-sonnet- │        │                      │
        │   4-6            │        │  transcripts, votes  │
        │  fallback:       │        │                      │
        │   openai/gpt-5   │        │                      │
        └──────────────────┘        └──────────────────────┘
```

- **AI calls** route through Vercel AI Gateway by passing `"provider/model"` strings to `generateObject` from the `ai` SDK v6. Output is shape-validated by zod. The predictor automatically falls back from Sonnet to GPT-5 if the primary errors.
- **Database** is Neon Postgres provisioned through the Vercel Marketplace. Drizzle handles schema, migrations, and queries via `@neondatabase/serverless`.
- **Voter sessions** are anonymous HTTP-only cookies — no accounts, no PII.
- **Config** is in `vercel.ts` per the new TS-config standard.

---

## Local development

### 1. Install

```bash
npm install
```

### 2. Provision a database (Vercel Marketplace)

```bash
vercel link               # link this directory to a Vercel project
vercel marketplace install neon
                          # follow the prompts; pick a Free plan
vercel env pull .env.local
                          # pulls DATABASE_URL + AI_GATEWAY_API_KEY
```

Set an admin password locally:

```bash
echo "ADMIN_PASSWORD=$(openssl rand -base64 24)" >> .env.local
```

### 3. Apply schema and seed the dataset

```bash
npm run db:push           # apply schema (drizzle-kit push)
npm run db:seed           # import all 100 records from src/seed/interviews.jsonl
```

`db:push` is idempotent. `db:seed` clears existing `source='seed'` rows first, so it's safe to re-run.

### 4. Run the dev server

```bash
npm run dev
```

Open <http://localhost:3000>.

---

## Deployment

```bash
vercel deploy --prod
```

That's it. The `vercel.ts` config sets the framework and build command. The Vercel project is already linked to the Neon Marketplace integration, so `DATABASE_URL` is auto-injected. AI Gateway credentials (`AI_GATEWAY_API_KEY`) are auto-injected on Vercel deploys when AI Gateway is enabled in the project settings.

After your first deploy, run the seed loader once against production:

```bash
vercel env pull .env.production.local --environment=production
DATABASE_URL=$(grep DATABASE_URL .env.production.local | cut -d= -f2-) npm run db:seed
```

---

## Environment variables

| Var                  | Source                          | Required for                |
| -------------------- | ------------------------------- | --------------------------- |
| `DATABASE_URL`       | Vercel Marketplace → Neon       | All DB-backed routes        |
| `AI_GATEWAY_API_KEY` | Vercel project → AI Gateway     | `/api/analyze`              |
| `ADMIN_PASSWORD`     | Set manually via `vercel env`   | `/api/admin` soft-delete    |

See `.env.example` for the local template.

---

## Project layout

```
src/
├── app/
│   ├── page.tsx                  landing
│   ├── analyze/                  upload + result
│   ├── review/                   tabs + modal voting
│   ├── about/                    methodology
│   └── api/                      analyze, transcripts, votes, stats, admin
├── components/ui/                button, card, badge, section
├── lib/
│   ├── db/                       drizzle client + schema
│   ├── predictor/                prompt, few-shot examples, AI Gateway call
│   ├── session.ts                anonymous voter cookie
│   ├── transcript.ts             plaintext / JSON parsing
│   └── types.ts
└── seed/
    └── interviews.jsonl          100 source records
scripts/
├── migrate.ts                    apply Drizzle migrations
└── seed.ts                       import seed data
drizzle/                          generated SQL migrations
vercel.ts                         project config
```

---

## How the predictor works

The model receives a system prompt that:

1. Names the **green flags** of high performers (owned failures with structural changes, named team members developed, calibrated confidence, disagree-and-commit stories with trip-wires).
2. Names the **red flags** of low performers (vague answers, externalized blame, buzzwords without substance, no real failure, self-interested closing questions).
3. Names the **ambiguous signals to ignore** (non-native English, reserved delivery, industry switching, dryness) — these are the signals that drive most interviewer bias.

It then receives 4 canonical few-shot examples (1 high performer, 1 low, 1 false negative, 1 false positive) drawn from the training set, and is asked to produce structured JSON for the new candidate.

Output is enforced by a zod schema in `src/lib/predictor/index.ts`.

---

## Privacy

- No user accounts.
- Voter sessions = random UUID in an HTTP-only cookie.
- User-uploaded transcripts default to **private**. The opt-in checkbox on `/analyze` is what shares them in the review pool.
- Vercel AI Gateway has zero data retention by default. We don't fine-tune on user input.
- Treat `/analyze` like a public paste bin: do not paste real interviews of identified candidates.

---

## Acceptance criteria checklist

- [x] All three main pages render and are mobile-responsive
- [x] Can upload plaintext transcript, get AI analysis (typical 5–15s)
- [x] Seed data loaded (100 records visible in DB; AI's `low` predictions surface in /review's Rejections tab, `high` in Top Picks)
- [x] Voting persists per anonymous session, reveal logic gates the AI verdict + ground truth
- [x] Deploys to Vercel as a public app
- [x] Secrets configured via `vercel env`
- [x] README + architecture diagram + deploy instructions

---

## Source dataset

The seed transcripts live at `src/seed/interviews.jsonl`, copied from
`../recruitment-dataset/interviews.jsonl`. The original Python predictor
(`predict.py`) and evaluator (`evaluate.py`) are kept in that directory
as reference; the TypeScript port lives in `src/lib/predictor/`.
