-- Apply AFTER the Better Auth schema has been created with: npx auth@latest migrate
-- All business records are tenant-scoped. Never expose this database directly to browsers.

create extension if not exists pgcrypto;

create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  legal_name text not null,
  trade_name text,
  tax_number text,
  country_code char(2) not null default 'AO',
  default_currency char(3) not null default 'AOA',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.profiles (
  user_id text primary key,
  company_id uuid references public.companies(id) on delete restrict,
  full_name text,
  role text not null default 'staff' check (role in ('owner','admin','manager','finance','sales','warehouse','staff')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null, email text, phone text, tax_number text, address text, notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.suppliers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null, email text, phone text, tax_number text, address text, notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  sku text, name text not null, description text, category text, unit text not null default 'un',
  cost_price numeric(14,2) not null default 0 check (cost_price >= 0),
  sale_price numeric(14,2) not null default 0 check (sale_price >= 0),
  is_active boolean not null default true, created_at timestamptz not null default now(),
  unique (company_id, sku)
);

create table if not exists public.warehouses (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null, location text, created_at timestamptz not null default now()
);

create table if not exists public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  warehouse_id uuid references public.warehouses(id) on delete set null,
  movement_type text not null check (movement_type in ('in','out','adjustment')),
  quantity numeric(14,3) not null check (quantity > 0),
  reference text, notes text, created_by text, created_at timestamptz not null default now()
);

create table if not exists public.quotes (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  customer_id uuid references public.customers(id) on delete set null,
  quote_number text not null,
  status text not null default 'draft' check (status in ('draft','sent','accepted','rejected','expired','converted')),
  currency char(3) not null default 'AOA',
  subtotal numeric(14,2) not null default 0,
  tax_total numeric(14,2) not null default 0,
  total numeric(14,2) not null default 0,
  valid_until date, notes text, created_by text, created_at timestamptz not null default now(),
  unique (company_id, quote_number)
);

create table if not exists public.quote_items (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.quotes(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  description text not null, quantity numeric(14,3) not null check (quantity > 0),
  unit_price numeric(14,2) not null check (unit_price >= 0),
  line_total numeric(14,2) generated always as (round(quantity * unit_price, 2)) stored
);

create index if not exists idx_profiles_company on public.profiles(company_id);
create index if not exists idx_customers_company on public.customers(company_id);
create index if not exists idx_suppliers_company on public.suppliers(company_id);
create index if not exists idx_products_company on public.products(company_id);
create index if not exists idx_stock_company_product on public.stock_movements(company_id, product_id);
create index if not exists idx_quotes_company_date on public.quotes(company_id, created_at desc);

-- Important: access is server-side only for this first release. Add tenant authorization
-- checks to every query/action before enabling any operational CRUD or external API.
