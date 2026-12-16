-- Supplier document archive, product source tracking, and automatic 25% service pricing.
-- Existing products are extended; existing inventory and sales records are preserved.
alter table public.products
  add column if not exists currency char(3) not null default 'AOA',
  add column if not exists markup_percent numeric(5,2) not null default 25 check (markup_percent >= 0 and markup_percent <= 500),
  add column if not exists supplier_id uuid,
  add column if not exists source_document text,
  add column if not exists pricing_basis text,
  add column if not exists price_review_due date,
  add column if not exists price_is_estimate boolean not null default false;

do $$ begin
  alter table public.products add constraint products_supplier_company_fk
    foreign key (supplier_id, company_id) references public.suppliers(id, company_id);
exception when duplicate_object then null; end $$;

create table if not exists public.supplier_documents (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  supplier_id uuid not null,
  document_name text not null,
  document_type text not null default 'catalogue'
    check (document_type in ('catalogue','price_list','quotation','datasheet','company_profile','other')),
  source_email text,
  gmail_thread_id text,
  gmail_message_id text,
  received_at timestamptz,
  source_currency char(3),
  incoterm text,
  notes text,
  extraction_status text not null default 'reviewed'
    check (extraction_status in ('received','extracted','reviewed','needs_review','archived')),
  created_at timestamptz not null default now(),
  constraint supplier_documents_supplier_company_fk
    foreign key (supplier_id,company_id) references public.suppliers(id,company_id)
);
create index if not exists supplier_documents_company_supplier_idx
  on public.supplier_documents(company_id,supplier_id,received_at desc);

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  service_code text,
  name text not null,
  category text not null,
  description text,
  unit text not null default 'serviço',
  cost_price numeric(14,2) check (cost_price is null or cost_price >= 0),
  currency char(3) not null default 'AOA',
  markup_percent numeric(5,2) not null default 25 check (markup_percent >= 0 and markup_percent <= 500),
  sale_price numeric(14,2) generated always as
    (case when cost_price is null then null else round(cost_price * (1 + markup_percent / 100), 2) end) stored,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint services_company_code_unique unique(company_id,service_code)
);
create index if not exists services_company_category_idx
  on public.services(company_id,category,is_active);

alter table public.supplier_documents enable row level security;
alter table public.services enable row level security;

drop policy if exists supplier_documents_company_read on public.supplier_documents;
create policy supplier_documents_company_read on public.supplier_documents for select to authenticated
using (exists(select 1 from public.profiles p where p.user_id=(select auth.uid())::text and p.company_id=supplier_documents.company_id and p.is_active=true));
drop policy if exists supplier_documents_manager_write on public.supplier_documents;
create policy supplier_documents_manager_write on public.supplier_documents for all to authenticated
using (exists(select 1 from public.profiles p where p.user_id=(select auth.uid())::text and p.company_id=supplier_documents.company_id and p.is_active=true and p.role in ('owner','admin','manager')))
with check (exists(select 1 from public.profiles p where p.user_id=(select auth.uid())::text and p.company_id=supplier_documents.company_id and p.is_active=true and p.role in ('owner','admin','manager')));

drop policy if exists services_company_read on public.services;
create policy services_company_read on public.services for select to authenticated
using (exists(select 1 from public.profiles p where p.user_id=(select auth.uid())::text and p.company_id=services.company_id and p.is_active=true));
drop policy if exists services_manager_write on public.services;
create policy services_manager_write on public.services for all to authenticated
using (exists(select 1 from public.profiles p where p.user_id=(select auth.uid())::text and p.company_id=services.company_id and p.is_active=true and p.role in ('owner','admin','manager')))
with check (exists(select 1 from public.profiles p where p.user_id=(select auth.uid())::text and p.company_id=services.company_id and p.is_active=true and p.role in ('owner','admin','manager')));
