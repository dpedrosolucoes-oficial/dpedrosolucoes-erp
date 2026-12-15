-- HR operational extensions: leave, attendance and payroll.
-- Apply after 004_billing_payments_and_accounting_plan.sql.

create table if not exists public.employee_leave_requests (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  employee_id uuid not null,
  leave_type text not null check (leave_type in ('annual','sick','unpaid','maternity','paternity','other')),
  start_date date not null,
  end_date date not null,
  reason text,
  status text not null default 'pending' check (status in ('pending','approved','rejected','cancelled')),
  reviewed_by text,
  reviewed_at timestamptz,
  created_by text,
  created_at timestamptz not null default now(),
  constraint employee_leave_dates_check check (end_date >= start_date),
  constraint employee_leave_employee_company_fk foreign key (company_id, employee_id)
    references public.employees(company_id, id) on delete cascade
);

create table if not exists public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  employee_id uuid not null,
  attendance_date date not null,
  check_in timestamptz,
  check_out timestamptz,
  status text not null default 'present' check (status in ('present','absent','late','remote','holiday','leave')),
  notes text,
  recorded_by text,
  created_at timestamptz not null default now(),
  constraint attendance_time_check check (check_out is null or check_in is null or check_out >= check_in),
  constraint attendance_employee_date_key unique (company_id, employee_id, attendance_date),
  constraint attendance_employee_company_fk foreign key (company_id, employee_id)
    references public.employees(company_id, id) on delete cascade
);

create table if not exists public.payroll_runs (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  period_month date not null,
  status text not null default 'draft' check (status in ('draft','approved','paid','void')),
  currency char(3) not null default 'AOA',
  notes text,
  created_by text,
  approved_by text,
  approved_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  constraint payroll_runs_company_period_key unique (company_id, period_month),
  constraint payroll_runs_company_id_id_key unique (company_id, id),
  constraint payroll_runs_month_start_check check (extract(day from period_month) = 1)
);

create table if not exists public.payroll_items (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  payroll_run_id uuid not null,
  employee_id uuid not null,
  base_salary numeric(14,2) not null check (base_salary >= 0),
  allowances numeric(14,2) not null default 0 check (allowances >= 0),
  deductions numeric(14,2) not null default 0 check (deductions >= 0),
  net_pay numeric(14,2) generated always as (round(base_salary + allowances - deductions, 2)) stored,
  notes text,
  created_at timestamptz not null default now(),
  constraint payroll_items_run_company_fk foreign key (company_id, payroll_run_id)
    references public.payroll_runs(company_id, id) on delete cascade,
  constraint payroll_items_employee_company_fk foreign key (company_id, employee_id)
    references public.employees(company_id, id) on delete restrict,
  constraint payroll_items_run_employee_key unique (company_id, payroll_run_id, employee_id),
  constraint payroll_items_deductions_check check (deductions <= base_salary + allowances)
);

create index if not exists idx_leave_company_employee_dates on public.employee_leave_requests(company_id, employee_id, start_date desc);
create index if not exists idx_attendance_company_date on public.attendance_records(company_id, attendance_date desc);
create index if not exists idx_payroll_runs_company_period on public.payroll_runs(company_id, period_month desc);
create index if not exists idx_payroll_items_company_run on public.payroll_items(company_id, payroll_run_id);

comment on table public.payroll_runs is 'Processamentos internos. Retenções fiscais e contribuições devem ser parametrizadas e validadas por especialista local.';
comment on table public.attendance_records is 'Registo de assiduidade; não substitui sistemas legalmente exigidos nem validação laboral.';
