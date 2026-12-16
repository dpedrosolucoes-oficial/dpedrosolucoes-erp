-- Supplier relationship tracking for the D.PEDRO SOLUÇÕES procurement pipeline.
alter table public.suppliers
  add column if not exists country text,
  add column if not exists website text,
  add column if not exists product_categories text[] not null default '{}',
  add column if not exists partnership_status text not null default 'prospect'
    check (partnership_status in ('prospect','contacted','qualified','negotiation','active','inactive','blocked')),
  add column if not exists next_follow_up_at date,
  add column if not exists last_contacted_at timestamptz;
create index if not exists idx_suppliers_company_status_followup
  on public.suppliers(company_id, partnership_status, next_follow_up_at);
comment on column public.suppliers.partnership_status is 'Estado do relacionamento comercial com o fornecedor.';
comment on column public.suppliers.product_categories is 'Categorias de produtos e serviços fornecidos.';
