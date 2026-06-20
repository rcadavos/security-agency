-- Bantay — initial schema (Security Agency Management, Philippines)
-- Run in the Supabase SQL editor or via `supabase db push`.
--
-- Multi-tenant: every business row carries agency_id. An agency maps to its
-- owner (owner_user_id = Supabase auth user id). Row Level Security enforces
-- tenant isolation at the database level — a user can only ever touch rows that
-- belong to an agency they own.

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------- enums
create type guard_status as enum ('active', 'on_leave', 'inactive', 'terminated');
create type credential_type as enum (
  'lisg', 'nbi_clearance', 'police_clearance', 'drug_test', 'neuro_test',
  'medical_cert', 'sbt_training', 'inservice_training', 'firearm_license', 'other'
);
create type ddo_type as enum ('client', 'internal');
create type ddo_status as enum ('draft', 'active', 'completed', 'cancelled');
create type incident_severity as enum ('low', 'medium', 'high', 'critical');

-- -------------------------------------------------------------- agencies
create table agencies (
  id uuid primary key default gen_random_uuid(),
  owner_user_id text not null,
  name text not null,
  lto_number text,
  lto_expiry date,
  padpao_number text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index agencies_owner_user_id_uq on agencies (owner_user_id);

-- ---------------------------------------------------------------- guards
create table guards (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references agencies (id) on delete cascade,
  first_name text not null,
  last_name text not null,
  middle_name text,
  employee_no text,
  phone text,
  email text,
  status guard_status not null default 'active',
  sss_no text,
  philhealth_no text,
  pagibig_no text,
  tin text,
  date_hired date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index guards_agency_idx on guards (agency_id);
create index guards_agency_status_idx on guards (agency_id, status);

-- ----------------------------------------------------------- credentials
create table credentials (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references agencies (id) on delete cascade,
  guard_id uuid not null references guards (id) on delete cascade,
  type credential_type not null,
  identifier text,
  issued_on date,
  expires_on date not null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index credentials_guard_idx on credentials (guard_id);
-- Drives the expiry tracker: "all credentials in this agency expiring soon".
create index credentials_agency_expiry_idx on credentials (agency_id, expires_on);

-- --------------------------------------------------------------- clients
create table clients (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references agencies (id) on delete cascade,
  name text not null,
  contact_name text,
  contact_email text,
  contact_phone text,
  address text,
  rate_per_guard_day numeric(12, 2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index clients_agency_idx on clients (agency_id);

-- ----------------------------------------------------------------- posts
create table posts (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references agencies (id) on delete cascade,
  client_id uuid references clients (id) on delete set null,
  name text not null,
  location text,
  geo_lat numeric(10, 7),
  geo_lng numeric(10, 7),
  geofence_radius_m numeric(8, 1),
  rate_per_guard_day numeric(12, 2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index posts_agency_idx on posts (agency_id);
create index posts_client_idx on posts (client_id);

-- ---------------------------------------------------- duty detail orders
create table duty_detail_orders (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references agencies (id) on delete cascade,
  type ddo_type not null default 'client',
  client_id uuid references clients (id) on delete cascade,
  reference text,
  title text,
  effective_from date not null,
  effective_to date,
  status ddo_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index ddo_agency_idx on duty_detail_orders (agency_id);
create index ddo_client_idx on duty_detail_orders (client_id);

create table duty_details (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references agencies (id) on delete cascade,
  ddo_id uuid not null references duty_detail_orders (id) on delete cascade,
  guard_id uuid not null references guards (id) on delete restrict,
  post_id uuid not null references posts (id) on delete restrict,
  shift_start time,
  shift_end time,
  date_from date not null,
  date_to date,
  created_at timestamptz not null default now()
);
create index duty_details_ddo_idx on duty_details (ddo_id);
create index duty_details_guard_idx on duty_details (guard_id);

-- ------------------------------------------------------------- incidents
create table incidents (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references agencies (id) on delete cascade,
  guard_id uuid references guards (id) on delete set null,
  post_id uuid references posts (id) on delete set null,
  occurred_at timestamptz not null,
  severity incident_severity not null default 'low',
  title text not null,
  description text,
  created_at timestamptz not null default now()
);
create index incidents_agency_idx on incidents (agency_id);
create index incidents_agency_occurred_idx on incidents (agency_id, occurred_at);

-- =====================================================================
-- Row Level Security — tenant isolation keyed on the agency owner.
-- =====================================================================
alter table agencies            enable row level security;
alter table guards              enable row level security;
alter table credentials         enable row level security;
alter table clients             enable row level security;
alter table posts               enable row level security;
alter table duty_detail_orders  enable row level security;
alter table duty_details        enable row level security;
alter table incidents           enable row level security;

-- A user fully controls the agency rows they own.
create policy agency_owner_all on agencies
  for all to authenticated
  using (owner_user_id = auth.uid()::text)
  with check (owner_user_id = auth.uid()::text);

-- Helper predicate reused by every child table: the row's agency must be owned
-- by the current user. (Expressed inline per-table since policies can't share.)
create policy guards_tenant on guards
  for all to authenticated
  using (agency_id in (select id from agencies where owner_user_id = auth.uid()::text))
  with check (agency_id in (select id from agencies where owner_user_id = auth.uid()::text));

create policy credentials_tenant on credentials
  for all to authenticated
  using (agency_id in (select id from agencies where owner_user_id = auth.uid()::text))
  with check (agency_id in (select id from agencies where owner_user_id = auth.uid()::text));

create policy clients_tenant on clients
  for all to authenticated
  using (agency_id in (select id from agencies where owner_user_id = auth.uid()::text))
  with check (agency_id in (select id from agencies where owner_user_id = auth.uid()::text));

create policy posts_tenant on posts
  for all to authenticated
  using (agency_id in (select id from agencies where owner_user_id = auth.uid()::text))
  with check (agency_id in (select id from agencies where owner_user_id = auth.uid()::text));

create policy ddo_tenant on duty_detail_orders
  for all to authenticated
  using (agency_id in (select id from agencies where owner_user_id = auth.uid()::text))
  with check (agency_id in (select id from agencies where owner_user_id = auth.uid()::text));

create policy duty_details_tenant on duty_details
  for all to authenticated
  using (agency_id in (select id from agencies where owner_user_id = auth.uid()::text))
  with check (agency_id in (select id from agencies where owner_user_id = auth.uid()::text));

create policy incidents_tenant on incidents
  for all to authenticated
  using (agency_id in (select id from agencies where owner_user_id = auth.uid()::text))
  with check (agency_id in (select id from agencies where owner_user_id = auth.uid()::text));
