-- Better-Me Phase 1: commercial foundation (additive migration)
-- Safe for existing accounts: does not alter auth.users or growth_profiles.
-- Do not run payment processing from the browser. Only trusted server functions may write billing state.

begin;

create table if not exists public.billing_plans (
  code text primary key check (code in ('free', 'plus_monthly', 'plus_yearly')),
  display_name text not null,
  currency text not null default 'MYR' check (currency = upper(currency) and length(currency) = 3),
  amount_minor integer not null default 0 check (amount_minor >= 0),
  interval_unit text not null check (interval_unit in ('none', 'month', 'year')),
  interval_count integer not null default 1 check (interval_count > 0),
  trial_days integer not null default 0 check (trial_days between 0 and 30),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.billing_plans (code, display_name, currency, amount_minor, interval_unit, interval_count, trial_days)
values
  ('free', 'Better-Me Free', 'MYR', 0, 'none', 1, 0),
  ('plus_monthly', 'Better-Me Plus Monthly', 'MYR', 1290, 'month', 1, 7),
  ('plus_yearly', 'Better-Me Plus Yearly', 'MYR', 9900, 'year', 1, 7)
on conflict (code) do nothing;

-- Feature catalogue per plan. Limits are configured here, not hard-coded in the UI.
create table if not exists public.plan_features (
  plan_code text not null references public.billing_plans(code) on delete cascade,
  feature_code text not null,
  is_enabled boolean not null default true,
  usage_limit integer check (usage_limit is null or usage_limit >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (plan_code, feature_code)
);

create table if not exists public.user_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_code text not null references public.billing_plans(code),
  provider text check (provider is null or provider in ('hitpay', 'stripe')),
  provider_customer_id text,
  provider_subscription_id text unique,
  status text not null default 'free'
    check (status in ('free', 'trialing', 'active', 'past_due', 'cancelled', 'expired', 'incomplete')),
  trial_started_at timestamptz,
  trial_ends_at timestamptz,
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint valid_trial_window check (
    trial_ends_at is null or trial_started_at is null or trial_ends_at > trial_started_at
  )
);
create index if not exists user_subscriptions_user_updated
  on public.user_subscriptions(user_id, updated_at desc);

-- Server-controlled feature grants. A user can read their own grants, but cannot create or edit them.
create table if not exists public.user_entitlements (
  user_id uuid not null references auth.users(id) on delete cascade,
  feature_code text not null,
  source text not null check (source in ('plan', 'trial', 'admin', 'promotion')),
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (user_id, feature_code)
);
create index if not exists user_entitlements_expiry
  on public.user_entitlements(user_id, expires_at);

-- Idempotency ledger for provider webhooks. Raw payload is private to service_role.
create table if not exists public.payment_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null check (provider in ('hitpay', 'stripe')),
  provider_event_id text not null,
  event_type text not null,
  payload jsonb not null default '{}'::jsonb,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  processing_error text,
  unique (provider, provider_event_id)
);

alter table public.billing_plans enable row level security;
alter table public.plan_features enable row level security;
alter table public.user_subscriptions enable row level security;
alter table public.user_entitlements enable row level security;
alter table public.payment_events enable row level security;

-- Public app users can only read active plan descriptions/prices.
drop policy if exists "Anyone can read active billing plans" on public.billing_plans;
create policy "Anyone can read active billing plans"
  on public.billing_plans for select to anon, authenticated
  using (is_active = true);

-- Feature availability is readable only for active public plans.
drop policy if exists "Anyone can read active plan features" on public.plan_features;
create policy "Anyone can read active plan features"
  on public.plan_features for select to anon, authenticated
  using (exists (
    select 1 from public.billing_plans p
    where p.code = plan_features.plan_code and p.is_active = true
  ));

-- Users may inspect their own subscription and entitlements. No client-side writes.
drop policy if exists "Users can read own subscriptions" on public.user_subscriptions;
create policy "Users can read own subscriptions"
  on public.user_subscriptions for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can read own entitlements" on public.user_entitlements;
create policy "Users can read own entitlements"
  on public.user_entitlements for select to authenticated
  using (auth.uid() = user_id);

-- Explicit grants: all billing writes are reserved for trusted server-side service_role functions.
revoke all on public.billing_plans, public.plan_features, public.user_subscriptions, public.user_entitlements, public.payment_events
  from public, anon, authenticated;
grant select on public.billing_plans, public.plan_features to anon, authenticated;
grant select on public.user_subscriptions, public.user_entitlements to authenticated;
grant select, insert, update, delete on public.billing_plans, public.plan_features, public.user_subscriptions,
  public.user_entitlements, public.payment_events to service_role;

commit;
