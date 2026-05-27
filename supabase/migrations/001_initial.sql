-- ============================================================
-- ContractAI — Initial Schema Migration
-- ============================================================

-- Enable required extensions
create extension if not exists "uuid-ossp";
create extension if not exists "pg_trgm"; -- full-text search on contract names

-- ============================================================
-- ORGANIZATIONS
-- ============================================================
create table public.organizations (
  id            uuid primary key default uuid_generate_v4(),
  name          text not null,
  slug          text not null unique,
  plan          text not null default 'free' check (plan in ('free', 'starter', 'pro', 'enterprise')),
  review_count  integer not null default 0,
  review_limit  integer not null default 3, -- free tier: 3 reviews/month
  stripe_customer_id text unique,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- ============================================================
-- ORG MEMBERS
-- ============================================================
create table public.org_members (
  id          uuid primary key default uuid_generate_v4(),
  org_id      uuid not null references public.organizations(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  role        text not null default 'member' check (role in ('owner', 'admin', 'member')),
  invited_at  timestamptz,
  joined_at   timestamptz not null default now(),
  unique (org_id, user_id)
);

-- ============================================================
-- CONTRACTS
-- ============================================================
create type public.contract_status as enum (
  'uploading',
  'pending',
  'analyzing',
  'completed',
  'failed'
);

create table public.contracts (
  id              uuid primary key default uuid_generate_v4(),
  org_id          uuid not null references public.organizations(id) on delete cascade,
  uploaded_by     uuid not null references auth.users(id),
  name            text not null,
  original_name   text not null,
  storage_path    text not null, -- supabase storage path
  file_size       bigint not null default 0,
  mime_type       text not null default 'application/pdf',
  page_count      integer,
  extracted_text  text, -- raw text from PDF parsing
  status          public.contract_status not null default 'pending',
  error_message   text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index idx_contracts_org_id on public.contracts(org_id);
create index idx_contracts_status on public.contracts(status);
create index idx_contracts_name_trgm on public.contracts using gin (name gin_trgm_ops);

-- ============================================================
-- CONTRACT ANALYSES
-- ============================================================
create table public.contract_analyses (
  id               uuid primary key default uuid_generate_v4(),
  contract_id      uuid not null unique references public.contracts(id) on delete cascade,
  risk_score       integer not null default 0 check (risk_score between 0 and 100),
  risk_level       text not null default 'low' check (risk_level in ('low', 'medium', 'high', 'critical')),
  summary          text,
  key_dates        jsonb not null default '[]'::jsonb,   -- [{label, date, description}]
  parties          jsonb not null default '[]'::jsonb,   -- [{name, role}]
  clauses          jsonb not null default '[]'::jsonb,   -- [{id, title, text, risk, category, suggestion}]
  missing_clauses  jsonb not null default '[]'::jsonb,   -- [{title, importance, description}]
  redlines         jsonb not null default '[]'::jsonb,   -- [{clause_id, original, suggested, reason}]
  model            text not null default 'gpt-4o',
  prompt_tokens    integer not null default 0,
  completion_tokens integer not null default 0,
  analyzed_at      timestamptz not null default now()
);

-- ============================================================
-- SUBSCRIPTIONS
-- ============================================================
create table public.subscriptions (
  id                   uuid primary key default uuid_generate_v4(),
  org_id               uuid not null unique references public.organizations(id) on delete cascade,
  stripe_subscription_id text unique,
  stripe_price_id      text,
  plan                 text not null default 'free',
  status               text not null default 'active' check (status in ('active', 'canceled', 'past_due', 'trialing', 'unpaid')),
  current_period_start timestamptz,
  current_period_end   timestamptz,
  cancel_at            timestamptz,
  canceled_at          timestamptz,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

-- ============================================================
-- AUDIT LOG
-- ============================================================
create table public.audit_logs (
  id         uuid primary key default uuid_generate_v4(),
  org_id     uuid references public.organizations(id) on delete set null,
  user_id    uuid references auth.users(id) on delete set null,
  action     text not null,
  resource   text,
  resource_id text,
  metadata   jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ============================================================
-- TRIGGERS — updated_at
-- ============================================================
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_organizations_updated_at
  before update on public.organizations
  for each row execute procedure public.set_updated_at();

create trigger trg_contracts_updated_at
  before update on public.contracts
  for each row execute procedure public.set_updated_at();

create trigger trg_subscriptions_updated_at
  before update on public.subscriptions
  for each row execute procedure public.set_updated_at();

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

-- Organizations
alter table public.organizations enable row level security;

create policy "org_members_can_view_org" on public.organizations
  for select using (
    exists (
      select 1 from public.org_members
      where org_id = organizations.id and user_id = auth.uid()
    )
  );

create policy "org_owners_can_update_org" on public.organizations
  for update using (
    exists (
      select 1 from public.org_members
      where org_id = organizations.id and user_id = auth.uid() and role in ('owner', 'admin')
    )
  );

-- Org Members
alter table public.org_members enable row level security;

create policy "members_can_view_their_org_members" on public.org_members
  for select using (
    org_id in (
      select org_id from public.org_members where user_id = auth.uid()
    )
  );

create policy "owners_can_manage_members" on public.org_members
  for all using (
    exists (
      select 1 from public.org_members om
      where om.org_id = org_members.org_id
        and om.user_id = auth.uid()
        and om.role in ('owner', 'admin')
    )
  );

-- Contracts
alter table public.contracts enable row level security;

create policy "org_members_can_view_contracts" on public.contracts
  for select using (
    org_id in (
      select org_id from public.org_members where user_id = auth.uid()
    )
  );

create policy "org_members_can_insert_contracts" on public.contracts
  for insert with check (
    org_id in (
      select org_id from public.org_members where user_id = auth.uid()
    )
  );

create policy "uploaders_and_admins_can_delete" on public.contracts
  for delete using (
    uploaded_by = auth.uid() or
    exists (
      select 1 from public.org_members
      where org_id = contracts.org_id and user_id = auth.uid() and role in ('owner', 'admin')
    )
  );

-- Contract Analyses
alter table public.contract_analyses enable row level security;

create policy "org_members_can_view_analyses" on public.contract_analyses
  for select using (
    exists (
      select 1 from public.contracts c
      join public.org_members om on om.org_id = c.org_id
      where c.id = contract_analyses.contract_id and om.user_id = auth.uid()
    )
  );

-- Subscriptions
alter table public.subscriptions enable row level security;

create policy "org_members_can_view_subscription" on public.subscriptions
  for select using (
    org_id in (
      select org_id from public.org_members where user_id = auth.uid()
    )
  );

-- ============================================================
-- HELPER FUNCTIONS
-- ============================================================

-- Auto-create org + membership when user signs up
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  new_org_id uuid;
  user_name text;
  org_slug text;
begin
  -- derive display name from email
  user_name := split_part(new.email, '@', 1);
  org_slug := lower(regexp_replace(user_name, '[^a-z0-9]', '-', 'g')) || '-' || substr(new.id::text, 1, 6);

  -- create personal org
  insert into public.organizations (name, slug)
  values (user_name || '''s Workspace', org_slug)
  returning id into new_org_id;

  -- add user as owner
  insert into public.org_members (org_id, user_id, role)
  values (new_org_id, new.id, 'owner');

  -- create free subscription
  insert into public.subscriptions (org_id, plan, status)
  values (new_org_id, 'free', 'active');

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Increment review count after analysis completes
create or replace function public.increment_org_review_count()
returns trigger language plpgsql security definer as $$
begin
  if new.risk_score is distinct from old.risk_score then
    update public.organizations o
    set review_count = review_count + 1
    from public.contracts c
    where c.id = new.contract_id and c.org_id = o.id;
  end if;
  return new;
end;
$$;

create trigger trg_increment_review_count
  after update on public.contract_analyses
  for each row execute procedure public.increment_org_review_count();

-- ============================================================
-- STORAGE BUCKETS (run in Supabase dashboard or via API)
-- ============================================================
-- insert into storage.buckets (id, name, public) values ('contracts', 'contracts', false);
-- RLS on storage:
-- create policy "org_members_can_upload" on storage.objects for insert
--   with check (bucket_id = 'contracts' and auth.role() = 'authenticated');
-- create policy "org_members_can_read" on storage.objects for select
--   using (bucket_id = 'contracts' and auth.role() = 'authenticated');
