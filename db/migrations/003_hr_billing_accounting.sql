-- HR, billing and double-entry accounting foundations.
-- Apply after 001_business_schema.sql and 002_operational_modules.sql.
-- Every record is scoped to a company. Server actions must enforce role checks.

create table if not exists public.employees (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  employee_number text not null,
  full_name text not null,
  email text,
  phone text,
  tax_number text,
  job_title text,
  department text,
  hire_date date,
  employment_status text not null default 'active'
    check (employment_status in ('active','on_leave','terminated')),
  base_salary numeric(14,2) not null default 0 check (base_salary >= 0),
  currency char(3) not null default 'AOA',
  notes text,
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint employees_company_number_key unique (company_id, employee_number),
  constraint employees_company_id_id_key unique (company_id, id)
);

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  customer_id uuid,
  invoice_number text not null,
  status text not null default 'draft'
    check (status in ('draft','issued','paid','void')),
  currency char(3) not null default 'AOA',
  subtotal numeric(14,2) not null default 0 check (subtotal >= 0),
  tax_total numeric(14,2) not null default 0 check (tax_total >= 0),
  total numeric(14,2) not null default 0 check (total >= 0),
  issue_date date not null default current_date,
  due_date date,
  notes text,
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint invoices_company_number_key unique (company_id, invoice_number),
  constraint invoices_customer_company_fk foreign key (company_id, customer_id)
    references public.customers(company_id, id) on delete set null (customer_id),
  constraint invoices_company_id_id_key unique (company_id, id)
);

create table if not exists public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  invoice_id uuid not null,
  product_id uuid,
  description text not null,
  quantity numeric(14,3) not null check (quantity > 0),
  unit_price numeric(14,2) not null check (unit_price >= 0),
  line_total numeric(14,2) generated always as (round(quantity * unit_price, 2)) stored,
  constraint invoice_items_invoice_company_fk foreign key (company_id, invoice_id)
    references public.invoices(company_id, id) on delete cascade,
  constraint invoice_items_product_company_fk foreign key (company_id, product_id)
    references public.products(company_id, id) on delete set null (product_id)
);

create table if not exists public.accounting_entries (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  entry_number text not null,
  entry_date date not null default current_date,
  description text not null,
  debit_account text not null,
  credit_account text not null,
  amount numeric(14,2) not null check (amount > 0),
  currency char(3) not null default 'AOA',
  source_type text,
  source_id uuid,
  status text not null default 'draft' check (status in ('draft','posted','void')),
  created_by text,
  created_at timestamptz not null default now(),
  constraint accounting_entries_company_number_key unique (company_id, entry_number),
  constraint accounting_entries_accounts_check check (debit_account <> credit_account)
);

create index if not exists idx_employees_company_status on public.employees(company_id, employment_status);
create index if not exists idx_invoices_company_date on public.invoices(company_id, issue_date desc);
create index if not exists idx_invoice_items_invoice on public.invoice_items(company_id, invoice_id);
create index if not exists idx_accounting_entries_company_date on public.accounting_entries(company_id, entry_date desc);

comment on table public.invoices is 'Documentos comerciais internos. Não equivale por si só a fatura fiscal certificada.';
comment on table public.accounting_entries is 'Lançamentos de dupla entrada; cada registo representa um débito e um crédito de igual valor.';
