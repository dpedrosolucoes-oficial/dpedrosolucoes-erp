-- Billing collections and configurable chart of accounts.
-- Apply after 003_hr_billing_accounting.sql.
alter table public.invoices
  add column if not exists paid_total numeric(14,2) not null default 0;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'invoices_paid_total_check') then
    alter table public.invoices add constraint invoices_paid_total_check
      check (paid_total >= 0 and paid_total <= total);
  end if;
end $$;

create table if not exists public.invoice_payments (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  invoice_id uuid not null,
  payment_date date not null default current_date,
  amount numeric(14,2) not null check (amount > 0),
  payment_method text not null,
  reference text,
  notes text,
  created_by text,
  created_at timestamptz not null default now(),
  constraint invoice_payments_invoice_company_fk foreign key (company_id, invoice_id)
    references public.invoices(company_id, id) on delete cascade
);

create table if not exists public.accounting_accounts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  account_code text not null,
  account_name text not null,
  account_type text not null check (account_type in ('asset','liability','equity','income','expense')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint accounting_accounts_company_code_key unique (company_id, account_code),
  constraint accounting_accounts_company_id_id_key unique (company_id, id)
);

create index if not exists idx_invoice_payments_company_invoice on public.invoice_payments(company_id, invoice_id, payment_date desc);
create index if not exists idx_accounting_accounts_company_type on public.accounting_accounts(company_id, account_type, account_code);

comment on table public.invoice_payments is 'Recebimentos parciais ou totais associados a documentos internos de faturação.';
comment on table public.accounting_accounts is 'Plano de contas configurável por empresa; os códigos devem ser validados pelo contabilista responsável.';
