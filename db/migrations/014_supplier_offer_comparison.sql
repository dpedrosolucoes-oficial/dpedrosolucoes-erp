-- Compare supplier quotations and international procurement terms.
create table if not exists public.supplier_offers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  supplier_id uuid not null,
  product_id uuid references public.products(id) on delete set null,
  product_description text not null,
  quantity numeric(18,3) not null check (quantity > 0),
  unit_price numeric(18,2) not null check (unit_price >= 0),
  currency char(3) not null default 'USD' check (currency in ('AOA','USD','EUR','CNY','TRY','ZAR')),
  incoterm text check (incoterm is null or incoterm in ('EXW','FCA','FOB','CFR','CIF','CPT','CIP','DAP','DPU','DDP')),
  shipping_cost numeric(18,2) not null default 0 check (shipping_cost >= 0),
  lead_time_days integer check (lead_time_days is null or lead_time_days >= 0),
  minimum_order_quantity numeric(18,3) check (minimum_order_quantity is null or minimum_order_quantity >= 0),
  valid_until date,
  status text not null default 'received' check (status in ('received','under_review','shortlisted','accepted','rejected','expired')),
  notes text,
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint supplier_offers_supplier_company_fk foreign key (supplier_id, company_id) references public.suppliers(id, company_id) on delete restrict
);
create index if not exists idx_supplier_offers_company_status_date on public.supplier_offers(company_id,status,created_at desc);
create index if not exists idx_supplier_offers_supplier on public.supplier_offers(company_id,supplier_id,created_at desc);
alter table public.supplier_offers enable row level security;
comment on table public.supplier_offers is 'Propostas comerciais de fornecedores para comparação de preços e condições de importação.';
