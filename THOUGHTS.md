# ContractAI — Founder's Build Notes
### by Manas Mourya

---

## Why I built this

I kept watching people I know — founders, freelancers, ops leads — sign contracts they didn't fully understand. Not because they were careless, but because proper legal review costs $300–$800 an hour and takes days to schedule. They'd either take the risk and sign, or lose the deal waiting.

The problem isn't intelligence. It's access. A solo founder negotiating with a large company is at a structural disadvantage: the other side has a legal team; they have a PDF and a deadline. ContractAI is my attempt to close that gap.

The goal isn't to replace a lawyer. It's to make sure you walk into every contract negotiation knowing exactly what you're agreeing to — which clauses are dangerous, which protections are missing, and specifically how to push back. A good AI analysis should feel like having a sharp colleague read the contract first and hand you a briefing before you go in.

---

## The product philosophy

**Speed over perfection.** The analysis doesn't need to be perfect. It needs to be fast enough and good enough that users catch the problems that matter. A 90-second turnaround that flags a missing liability cap is worth more than a 3-day legal review that arrives after the deadline.

**Structured output is everything.** The core insight behind the AI layer is that GPT-4o's JSON mode, with a tight schema and careful prompting, produces reliably structured data — not freeform prose. Every clause gets an ID, a category, a risk level, and a suggestion. That structure is what lets you build a real product around it: filter by risk, sort by category, generate a redline document. Raw AI prose is a demo; structured AI output is a product.

**Risk score as a forcing function.** The 0–100 risk score is deliberately opinionated. It's a bit blunt — there's nuance that doesn't compress into a number — but it serves a purpose: it makes the contract's danger tangible. "High risk" is abstract. "Your contract scored 71/100 — here's exactly why" starts a conversation. The score is also the thing users share with their teams. It's the hook.

**Charge for value at the point of value.** The pricing model (reviews/month) ties revenue directly to the action that creates value. You don't pay for seats or storage — you pay for the thing ContractAI does. This also creates a natural upsell curve: a user who's hitting their 3-review free limit and has a stack of contracts to review converts themselves.

---

## Why this stack

**Next.js 14 App Router** was the obvious choice. Server Components mean zero client-side waterfall for the dashboard — the contract list, org data, and analysis results all come from a single server-rendered pass. The file-based API routes keep everything in one repo. And Vercel deployment is genuinely one command.

**Supabase over a custom Postgres setup** because the three things that kill early SaaS projects are auth, file storage, and multi-tenancy. Supabase solves all three: Auth handles Google OAuth and email/password, Storage handles the PDF bucket, and Row Level Security handles org isolation at the database layer rather than the application layer. RLS is the killer feature — it means the API can never accidentally return another org's contracts even if I write a bad query. That's a security guarantee I'd spend weeks building manually.

**The RLS + trigger approach to multi-tenancy** is the architecture decision I'm most pleased with. When a user signs up, a PostgreSQL trigger auto-creates their org, membership, and free subscription in a single atomic transaction. No race conditions, no missing setup steps, no "user exists but org doesn't" edge cases. The database invariant is always satisfied. The `handle_new_user` trigger is 20 lines of SQL that replaces an entire onboarding state machine.

**OpenAI GPT-4o over Claude or other models** for one practical reason: JSON mode. The `response_format: { type: 'json_object' }` parameter gives me a hard guarantee that the model's output is parseable JSON. Combined with a detailed schema in the prompt and `temperature: 0.1` for determinism, the output is reliable enough to store directly in PostgreSQL JSONB columns without validation failures. The model is also genuinely good at clause classification — it understands legal language well enough to distinguish an indemnification clause from a warranty clause, and to know when a limitation of liability is dangerously broad.

**Stripe subscriptions over usage billing** because subscription revenue is predictable and usage billing for AI is unpredictable and anxiety-inducing for users. I'd rather absorb the variance in GPT-4o costs and give users a flat monthly number they can plan around. The webhook → database sync pattern (subscription events → update `organizations.plan`) is battle-tested and keeps billing state as a first-class citizen in the database.

---

## What I got right

**Extracting the text in the upload step, not the analysis step.** PDF text extraction via `pdf-parse` happens at upload time and the result is stored in the database. This means the AI analysis step is a pure function over text: it doesn't need to touch the file system or Supabase Storage. It makes the analysis route fast, testable, and retryable. If the OpenAI call fails, I can retry without re-reading the PDF.

**The status state machine.** `uploading → pending → analyzing → completed | failed` maps exactly to what the UI needs to display. The dashboard can show a spinner, a retry button, or a results view without any client-side polling logic — it just reads the status from the database. When status is `analyzing`, the page shows a spinner. When it's `completed`, it shows the analysis. The contract list page renders status badges without any async state.

**Using `createAdminClient()` only in the analysis route.** The admin (service role) client bypasses RLS. I deliberately limited its use to the analyze route, where I need to update the contract's status regardless of which user is making the request. Every other route uses the user-scoped client so RLS provides the access boundary. This is the right separation.

**The usage meter in the sidebar.** Small product decision, big behavioral impact. Showing users exactly where they are in their review limit (with a progress bar) does two things: it builds urgency for free users, and it makes paid users feel like they're getting value. The "Upgrade for more →" link appears inline without being pushy. Users who are close to their limit see it every time they navigate.

---

## What I'd do differently at v2

**Async analysis via background jobs.** Right now the analysis is synchronous — the HTTP request hangs while GPT-4o runs. For short contracts this is fine (15–20 seconds), but for 100-page agreements it's a timeout risk. The right architecture is: upload → save to DB → queue a background job (Trigger.dev or Inngest) → job runs analysis and updates DB → client polls or receives a webhook. This also enables progress streaming to the UI.

**Per-clause confidence scores.** GPT-4o knows when it's uncertain, but the current prompt doesn't ask it to express that. Adding a `confidence: 0.0–1.0` field to each clause lets the UI surface "AI is less certain about this one" — which is honest and builds trust. Users shouldn't treat every output equally.

**Contract comparison.** The most common workflow after reviewing a contract is comparing it to a standard template or a prior version. "How does this NDA differ from our standard NDA?" is a question ContractAI is technically positioned to answer — two documents, same analysis schema, diff the structured output. This is a Pro feature waiting to happen.

**Export to Word with tracked changes.** The redlines are usable in the UI but users want to take them back to their counterparty. Generating a `.docx` with the original text and tracked-change suggestions would close the workflow loop. Users wouldn't need to manually copy-paste the AI's suggested language.

**Stripe webhooks for review count reset.** I reset `review_count` to 0 on `invoice.payment_succeeded`. This is correct for monthly billing but breaks for annual plans and proration. A more robust implementation would compute available reviews from the subscription's `current_period_start` and actual usage in the DB, rather than maintaining a counter.

---

## What the bug-fixing pass taught me

Building fast means bugs are inevitable — the question is whether you catch them before users do. Here's what the post-build audit turned up and what each one means structurally:

**`experimental.serverComponentsExternalPackages` → `serverExternalPackages`** — Next.js quietly moved this config key in v14.1. The app runs fine locally (dev mode is forgiving) but would fail in subtle ways in production where `pdf-parse` tries to load native Node binaries in an Edge-incompatible context. The kind of bug that costs an hour of confused Vercel logs. Lesson: read the framework migration guide, not just the changelog.

**`useSearchParams()` without Suspense** — Next.js 14 is strict about this at build time. The build fails entirely unless the hook is inside a Suspense boundary. It's a good constraint — it forces you to isolate which UI depends on URL state — but it's a sharp edge coming from Pages Router habits. Extracting `LoginForm` as a child component wrapped in `<Suspense>` is the right pattern and now a reflex I'll carry forward.

**`.in('contract_id', [])` with an empty array** — Supabase's PostgREST implementation of `IN` with an empty array is undefined behavior. On some versions it returns all rows; on others it errors. A one-line length guard prevents what could be a serious data exposure. Always guard filter queries against empty inputs.

**Review limit only enforced for free users** — A real business logic bug. The `org.plan === 'free' &&` check meant Starter and Pro subscribers could upload unlimited contracts regardless of their `review_limit`. The limit column exists for a reason — enforce it uniformly. "Don't block paid users" is not a reason to skip the check; the limit is their plan's feature boundary.

**Active nav state in a Server Component** — You can't call `usePathname()` in a Server Component. The nav worked, but every page looked identical in the sidebar. Extracting `NavLinks` as a Client Component is the idiomatic Next.js 14 answer: Server Components own the shell and data, Client Components own interactivity. The boundary is intentional.

**Search form losing filter state** — URL-driven UI is a discipline. When search and status filter are both encoded in the URL, every navigation action must preserve the full parameter set. A missing `hidden` input in a form, or a pagination link that forgets to append a query param, silently breaks the user's mental model. The fix is boring; the principle matters: the URL is the single source of truth for all filter state.

The audit reminded me that the real cost of moving fast isn't the bugs you ship — it's the debugging time later when context is gone. Writing things down like this is the investment that makes future-you faster, not slower.

---

## The one-day build philosophy

The reason this can be built in a day is not that it's simple — it's that the stack decisions eliminate entire categories of work. Supabase Auth means I never write a JWT validation layer. Supabase RLS means I never write an authorization middleware. Stripe Checkout means I never build a payment form. Vercel means I never configure a deployment pipeline.

Each of those things would take a week to do correctly from scratch. By standing on well-engineered platforms, I can spend a day building the thing that's actually different — the AI analysis pipeline, the risk visualization, the product experience — instead of rebuilding infrastructure that already exists.

The best architecture decision is often "don't build it." The second best is "use the version someone else already made production-grade."

---

*Built with Next.js 14, Supabase, OpenAI GPT-4o, and Stripe.*
*Manas Mourya — May 2026*
