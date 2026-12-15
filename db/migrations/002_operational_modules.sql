-- ERP operational tables for D.PEDRO SOLUÇÕES.
-- Apply after 001_business_schema.sql. All references are tenant-scoped.
-- The application must still authorize every operation server-side by company_id and role.

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'customers_company_id_id_key') then
    alter table public.customers add constraint customers_company_id_id_key unique (company_id, id);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'suppliers_company_id_id_key') then
    alter table public.suppliers add constraint suppliers_company_id_id_key unique (company_id, id);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'products_company_id_id_key') then
    alter table public.products add constraint products_company_id_id_key unique (company_id, id);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'warehouses_company_id_id_key') then
    alter table public.warehouses add constraint warehouses_company_id_id_key unique (company_id, id);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'quotes_company_id_id_key') then
    alter table public.quotes add constraint quotes_company_id_id_key unique (company_id, id);
  end if;
end $$;

create table if not exists public.sales_orders (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  customer_id uuid,
  order_number text not null,
  status text not null default 'draft' check (status in ('draft','confirmed','processing','fulfilled','cancelled')),
  currency char(3) not null default 'AOA',
  subtotal numeric(14,2) not null default 0 check (subtotal >= 0),
  tax_total numeric(14,2) not null default 0 check (tax_total >= 0),
  total numeric(14,2) not null default 0 check (total >= 0),
  order_date date not null default current_date,
  notes text,
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sales_orders_company_number_key unique (company_id, order_number),
  constraint sales_orders_customer_company_fk foreign key (company_id, customer_id)
    references public.customers(company_id, id) on delete set null (customer_id),
  constraint sales_orders_company_id_id_key unique (company_id, id)
);

create table if not exists public.sales_order_items (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  sales_order_id uuid not null,
  product_id uuid,
  description text not null,
  quantity numeric(14,3) not null check (quantity > 0),
  unit_price numeric(14,2) not null check (unit_price >= 0),
  line_total numeric(14,2) generated always as (round(quantity * unit_price, 2)) stored,
  constraint sales_order_items_order_company_fk foreign key (company_id, sales_order_id)
    references public.sales_orders(company_id, id) on delete cascade,
  constraint sales_order_items_product_company_fk foreign key (company_id, product_id)
    references public.products(company_id, id) on delete set null (product_id)
);

create table if not exists public.purchase_orders (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  supplier_id uuid,
  order_number text not null,
  status text not null default 'draft' check (status in ('draft','sent','partially_received','received','cancelled')),
  currency char(3) not null default 'AOA',
  subtotal numeric(14,2) not null default 0 check (subtotal >= 0),
  tax_total numeric(14,2) not null default 0 check (tax_total >= 0),
  total numeric(14,2) not null default 0 check (total >= 0),
  order_date date not null default current_date,
  expected_date date,
  notes text,
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint purchase_orders_company_number_key unique (company_id, order_number),
  constraint purchase_orders_supplier_company_fk foreign key (company_id, supplier_id)
    references public.suppliers(company_id, id) on delete set null (supplier_id),
  constraint purchase_orders_company_id_id_key unique (company_id, id)
);

create table if not exists public.purchase_order_items (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  purchase_order_id uuid not null,
  product_id uuid,
  description text not null,
  quantity numeric(14,3) not null check (quantity > 0),
  received_quantity numeric(14,3) not null default 0 check (received_quantity >= 0),
  unit_cost numeric(14,2) not null check (unit_cost >= 0),
  line_total numeric(14,2) generated always as (round(quantity * unit_cost, 2)) stored,
  constraint purchase_order_items_order_company_fk foreign key (company_id, purchase_order_id)
    references public.purchase_orders(company_id, id) on delete cascade,
  constraint purchase_order_items_product_company_fk foreign key (company_id, product_id)
    references public.products(company_id, id) on delete set null (product_id),
  constraint purchase_order_items_received_check check (received_quantity <= quantity)
);

create table if not exists public.finance_transactions (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  transaction_type text not null check (transaction_type in ('income','expense')),
  category text not null,
  description text not null,
  amount numeric(14,2) not null check (amount > 0),
  currency char(3) not null default 'AOA',
  payment_method text,
  reference text,
  transaction_date date not null default current_date,
  status text not null default 'posted' check (status in ('pending','posted','void')),
  related_customer_id uuid,
  related_supplier_id uuid,
  created_by text,
  created_at timestamptz not null default now(),
  constraint finance_customer_company_fk foreign key (company_id, related_customer_id)
    references public.customers(company_id, id) on delete set null (related_customer_id),
  constraint finance_supplier_company_fk foreign key (company_id, related_supplier_id)
    references public.suppliers(company_id, id) on delete set null (related_supplier_id)
);

create table if not exists public.audit_logs (
  id bigserial primary key,
  company_id uuid not null references public.companies(id) on delete cascade,
  actor_user_id text,
  action text not null,
  entity_type text not null,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_sales_orders_company_date on public.sales_orders(company_id, order_date desc);
create index if not exists idx_sales_items_order on public.sales_order_items(company_id, sales_order_id);
create index if not exists idx_purchase_orders_company_date on public.purchase_orders(company_id, order_date desc);
create index if not exists idx_purchase_items_order on public.purchase_order_items(company_id, purchase_order_id);
create index if not exists idx_finance_company_date on public.finance_transactions(company_id, transaction_date desc);
create index if not exists idx_audit_logs_company_date on public.audit_logs(company_id, created_at desc);

comment on table public.audit_logs is 'Registo de auditoria; nunca guardar palavras-passe, tokens ou segredos em metadata.';
