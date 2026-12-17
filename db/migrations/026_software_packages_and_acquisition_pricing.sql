create table if not exists public.software_packages (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  package_code text not null,
  package_name text not null,
  description text,
  acquisition_price numeric(18,2),
  acquisition_currency char(3) not null default 'AOA',
  sale_price_aoa numeric(18,2),
  fx_rate_to_aoa numeric(18,6),
  fx_rate_date date,
  markup_percent numeric(5,2) not null default 25 check(markup_percent=25),
  source_url text,
  source_document text,
  price_verified boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(company_id,package_code)
);
create index if not exists software_packages_product_idx on public.software_packages(company_id,product_id,is_active);
alter table public.software_packages enable row level security;
drop policy if exists software_packages_public_read on public.software_packages;
create policy software_packages_public_read on public.software_packages for select to anon,authenticated
using(is_active=true and price_verified=true);
drop policy if exists software_packages_company_read on public.software_packages;
create policy software_packages_company_read on public.software_packages for select to authenticated
using(exists(select 1 from public.profiles p where p.user_id=(select auth.uid())::text and p.company_id=software_packages.company_id and p.is_active=true));
drop policy if exists software_packages_manage on public.software_packages;
create policy software_packages_manage on public.software_packages for all to authenticated
using(exists(select 1 from public.profiles p where p.user_id=(select auth.uid())::text and p.company_id=software_packages.company_id and p.is_active=true and p.role in ('owner','admin','manager')))
with check(exists(select 1 from public.profiles p where p.user_id=(select auth.uid())::text and p.company_id=software_packages.company_id and p.is_active=true and p.role in ('owner','admin','manager')));
