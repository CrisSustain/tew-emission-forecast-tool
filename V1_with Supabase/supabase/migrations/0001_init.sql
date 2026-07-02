-- TEW Emission Forecast Tool — initial schema
-- Tier 3: D3 (persisted) + A3 (authorization via custom access codes, no Supabase Auth)
-- All tables are RLS deny-all for anon/authenticated. All reads/writes happen
-- exclusively through Netlify Functions using the service role key.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- monthly_values: one row per year+month for TEW, three CO2e categories.
-- A category is NULL until the Owner has entered that category for that
-- month — this is what lets the forecast formula (Section 9) detect gaps
-- per category, and what "Reminder senden" reports as missing.
-- ---------------------------------------------------------------------------
create table if not exists monthly_values (
  id uuid primary key default gen_random_uuid(),
  year int not null check (year >= 2000 and year <= 2100),
  month int not null check (month between 1 and 12),
  scope1_stationary_t numeric,
  scope1_mobile_t numeric,
  scope2_t numeric,
  updated_at timestamptz not null default now(),
  unique (year, month)
);

-- ---------------------------------------------------------------------------
-- annual_legacy_values: years with only an annual (VEA) total, no monthly
-- breakdown available.
-- ---------------------------------------------------------------------------
create table if not exists annual_legacy_values (
  id uuid primary key default gen_random_uuid(),
  year int not null unique check (year >= 2000 and year <= 2100),
  scope1_stationary_t numeric not null,
  scope1_mobile_t numeric not null,
  scope2_t numeric not null,
  source_note text
);

-- ---------------------------------------------------------------------------
-- access_codes: two static, shared role codes, stored hashed only.
-- Populated once by the builder at build time (see docs/supabase-setup.md).
-- Never read by the frontend directly; only compared inside the
-- code-check Netlify Function using the service role key.
-- ---------------------------------------------------------------------------
create table if not exists access_codes (
  role_name text primary key check (role_name in ('owner', 'management')),
  code_hash text not null
);

-- ---------------------------------------------------------------------------
-- settings: key-value store (reminder_email, default_reference_basis, ...)
-- ---------------------------------------------------------------------------
create table if not exists settings (
  key text primary key,
  value text
);

insert into settings (key, value) values
  ('default_reference_basis', 'prior_year')
on conflict (key) do nothing;

-- ---------------------------------------------------------------------------
-- Row Level Security — deny all direct client access on every table.
-- There is no Supabase Auth session in this app (auth.uid() does not apply);
-- authorization is centralized in the Netlify Functions layer instead.
-- ---------------------------------------------------------------------------
alter table monthly_values enable row level security;
alter table annual_legacy_values enable row level security;
alter table access_codes enable row level security;
alter table settings enable row level security;

-- No policies are created for anon/authenticated on any table (default deny).
-- Belt-and-suspenders: explicitly revoke table privileges from those roles
-- so even a future accidental policy can't leak data without also granting.
revoke all on monthly_values from anon, authenticated;
revoke all on annual_legacy_values from anon, authenticated;
revoke all on access_codes from anon, authenticated;
revoke all on settings from anon, authenticated;
