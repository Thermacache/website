-- Optional: table for storing pilot enquiries (used when SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set).
create table if not exists public.pilot_requests (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text not null,
  email text not null,
  company text not null,
  gpus text not null,
  stack text,
  notes text
);
-- Only the server (service role) writes or reads; no public access.
alter table public.pilot_requests enable row level security;
