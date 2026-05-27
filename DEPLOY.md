# ContractAI — Deploy Guide + One-Day Build Plan

## One-Day Build Schedule

```
Hour 1–2   │ Project setup, Supabase DB, environment config
Hour 3–4   │ Auth flow (login, signup, OAuth callback)
Hour 5–6   │ Contract upload + PDF extraction API
Hour 7–8   │ OpenAI analysis pipeline (lib/openai/analyze.ts)
Hour 9–10  │ Dashboard UI + contract list
Hour 11    │ Analysis results page
Hour 12    │ Stripe billing integration + webhooks
Hour 13    │ Landing page + pricing page
Hour 14    │ Deploy to Vercel, DNS, smoke tests
```

---

## Step 1 — Supabase Setup (~30 min)

1. Create a new project at https://supabase.com
2. Run the migration:
   - Go to SQL Editor → New query
   - Paste contents of `supabase/migrations/001_initial.sql`
   - Click Run
3. Create Storage bucket:
   ```sql
   INSERT INTO storage.buckets (id, name, public) VALUES ('contracts', 'contracts', false);

   -- Storage RLS policies
   CREATE POLICY "auth_upload" ON storage.objects FOR INSERT
     WITH CHECK (bucket_id = 'contracts' AND auth.role() = 'authenticated');

   CREATE POLICY "auth_read" ON storage.objects FOR SELECT
     USING (bucket_id = 'contracts' AND auth.role() = 'authenticated');

   CREATE POLICY "auth_delete" ON storage.objects FOR DELETE
     USING (bucket_id = 'contracts' AND auth.role() = 'authenticated');
   ```
4. Enable Google OAuth (optional):
   - Authentication → Providers → Google → Enable
   - Add Client ID + Secret from Google Cloud Console
   - Authorized redirect URI: `https://YOUR_SUPABASE_URL/auth/v1/callback`
5. Copy your keys:
   - Project Settings → API → `URL`, `anon key`, `service_role key`

---

## Step 2 — Stripe Setup (~20 min)

1. Create a Stripe account at https://stripe.com
2. Create two products:
   - **Starter** — $49/month recurring
   - **Pro** — $149/month recurring
3. Copy the Price IDs (looks like `price_1...`)
4. For webhooks:
   - Stripe Dashboard → Developers → Webhooks → Add endpoint
   - Endpoint URL: `https://your-domain.com/api/webhooks/stripe`
   - Events to listen:
     - `customer.subscription.created`
     - `customer.subscription.updated`
     - `customer.subscription.deleted`
     - `invoice.payment_succeeded`
     - `invoice.payment_failed`
   - Copy the Signing Secret (`whsec_...`)

---

## Step 3 — Environment Variables

Create `.env.local` from `.env.example`:

```bash
cp .env.example .env.local
```

Fill in all values:
```
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
OPENAI_API_KEY=sk-proj-...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_...
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRICE_STARTER=price_...
STRIPE_PRICE_PRO=price_...
NEXT_PUBLIC_APP_URL=https://your-domain.com
```

---

## Step 4 — Local Development

```bash
# Install dependencies
npm install

# Run locally
npm run dev

# In a separate terminal, forward Stripe webhooks
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

Open http://localhost:3000 — create an account, the DB trigger auto-creates your org.

---

## Step 5 — Deploy to Vercel (~15 min)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Set environment variables
vercel env add NEXT_PUBLIC_SUPABASE_URL production
vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY production
vercel env add SUPABASE_SERVICE_ROLE_KEY production
vercel env add OPENAI_API_KEY production
vercel env add STRIPE_SECRET_KEY production
vercel env add STRIPE_WEBHOOK_SECRET production
vercel env add STRIPE_PRICE_STARTER production
vercel env add STRIPE_PRICE_PRO production
vercel env add NEXT_PUBLIC_APP_URL production

# Redeploy with env vars
vercel --prod
```

Or use the Vercel Dashboard → Import Git Repository.

---

## Step 6 — Post-Deploy Checklist

- [ ] Supabase `Site URL` set to your production domain
  - Authentication → URL Configuration → Site URL
- [ ] Supabase `Redirect URLs` allow list includes `https://your-domain.com/auth/callback`
- [ ] Stripe webhook endpoint updated to production URL
- [ ] `NEXT_PUBLIC_APP_URL` set to production domain
- [ ] Test signup flow end-to-end
- [ ] Test contract upload + analysis
- [ ] Test Stripe checkout (use test mode first: `pk_test_...`)
- [ ] Run `stripe listen` in production (or use Stripe's hosted webhook)

---

## Step 7 — Generate Supabase TypeScript Types (optional but recommended)

```bash
npx supabase gen types typescript \
  --project-id YOUR_PROJECT_ID \
  > lib/supabase/database.types.ts
```

---

## Architecture Summary

```
Browser
  └── Next.js 14 App Router (Vercel Edge + Node)
        ├── /app/(marketing)     → Public landing + pricing
        ├── /app/(auth)          → Login, signup, OAuth callback
        ├── /app/(dashboard)     → Protected routes (middleware.ts)
        │     ├── /dashboard     → Overview stats
        │     ├── /contracts     → Contract list + upload
        │     ├── /contracts/[id]→ Analysis results
        │     └── /billing       → Stripe plans
        └── /app/api
              ├── /contracts         → Upload, list
              ├── /contracts/[id]    → Get, delete
              ├── /contracts/[id]/analyze → GPT-4o analysis
              ├── /billing/session   → Stripe checkout/portal
              └── /webhooks/stripe   → Stripe event handler

Services:
  Supabase  → PostgreSQL (RLS) + Auth (JWT) + Storage (PDFs)
  OpenAI    → GPT-4o (structured JSON output, 8K tokens)
  Stripe    → Subscriptions, Customer Portal, Webhooks
  Vercel    → Hosting, serverless functions, edge middleware
```

---

## Cost Estimate (at launch)

| Service    | Cost                                   |
|------------|----------------------------------------|
| Vercel     | Free (Hobby) → $20/mo (Pro)            |
| Supabase   | Free → $25/mo (Pro at 10k MAU)         |
| OpenAI     | ~$0.05–0.15 per contract (GPT-4o)      |
| Stripe     | 2.9% + 30¢ per transaction             |
| **Total**  | **~$45/mo fixed + ~$0.10/analysis**    |

At $49/mo starter plan → profitable after ~1 customer.

---

## Scaling Considerations

When you outgrow the MVP:
- **PDF queue**: Move PDF extraction + analysis to a background job (e.g., Inngest, Trigger.dev) to handle large files without serverless timeout
- **Caching**: Cache analysis results in Redis (Upstash) to serve re-views instantly
- **Rate limiting**: Add Upstash Redis rate limiting on `/api/contracts/[id]/analyze`
- **Monitoring**: Add Sentry for error tracking, PostHog for analytics
- **Multi-region**: Supabase read replicas, Vercel regional deployments
- **SOC 2**: Audit logging is already in the schema — wire it up to all mutations
