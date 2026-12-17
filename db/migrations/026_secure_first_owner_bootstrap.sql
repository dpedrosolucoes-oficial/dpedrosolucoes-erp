-- One-time first owner setup is claimed through a server-only secret and authenticated company email.
create table if not exists public.admin_bootstrap_claims (
  company_id uuid primary key references public.companies(id) on delete cascade,
  claimed_by text not null unique,
  claimed_at timestamptz not null default now()
);
alter table public.admin_bootstrap_claims enable row level security;
revoke all on public.admin_bootstrap_claims from anon, authenticated;
