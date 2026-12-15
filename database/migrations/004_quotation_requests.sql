-- D.PEDRO SOLUÇÕES ERP
-- Public quotation requests submitted from the product catalogue.
-- Apply this migration to the Neon PostgreSQL database before enabling /api/cotacoes.

create table if not exists public.quotation_requests (
  id uuid primary key default gen_random_uuid(),
  reference varchar(40) not null unique,
  contact_name varchar(120) not null,
  company_name varchar(160) not null,
  tax_number varchar(40),
  email varchar(254) not null,
  phone varchar(40) not null,
  notes text,
  status varchar(24) not null default 'pending'
    check (status in ('pending', 'reviewing', 'quoted', 'accepted', 'rejected', 'cancelled')),
  source varchar(40) not null default 'public_catalog',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.quotation_request_items (
  id uuid primary key default gen_random_uuid(),
  quotation_id uuid not null references public.quotation_requests(id) on delete cascade,
  product_code varchar(80) not null,
  product_name varchar(180) not null,
  quantity integer not null check (quantity between 1 and 99),
  created_at timestamptz not null default now()
);

create index if not exists quotation_requests_created_at_idx
  on public.quotation_requests (created_at desc);
create index if not exists quotation_requests_status_idx
  on public.quotation_requests (status);
create index if not exists quotation_request_items_quotation_id_idx
  on public.quotation_request_items (quotation_id);
