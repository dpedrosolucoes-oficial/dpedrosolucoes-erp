-- Complete project management: construction, teams, materials, finance links and documents.
-- This migration extends the existing projects/project_tasks tables; it does not replace them.
alter table public.projects
  add column if not exists project_type text not null default 'general',
  add column if not exists location text,
  add column if not exists objectives text,
  add column if not exists responsible_employee_id uuid,
  add column if not exists approved_budget numeric(14,2),
  add column if not exists actual_start_date date,
  add column if not exists completed_at timestamptz;

do $$ begin
  alter table public.projects add constraint projects_responsible_employee_company_fk
    foreign key (company_id, responsible_employee_id) references public.employees(company_id, id);
exception when duplicate_object then null; end $$;

alter table public.project_tasks
  add column if not exists start_date date,
  add column if not exists estimated_hours numeric(8,2) not null default 0,
  add column if not exists actual_hours numeric(8,2) not null default 0,
  add column if not exists employee_id uuid;

do $$ begin
  alter table public.project_tasks add constraint project_tasks_employee_company_fk
    foreign key (company_id, employee_id) references public.employees(company_id, id);
exception when duplicate_object then null; end $$;

alter table public.quotes add column if not exists project_id uuid;
alter table public.sales_orders add column if not exists project_id uuid;
alter table public.purchase_orders add column if not exists project_id uuid;
alter table public.finance_transactions add column if not exists project_id uuid;
alter table public.invoices add column if not exists project_id uuid;
alter table public.stock_movements add column if not exists project_id uuid;

do $$ begin
  alter table public.quotes add constraint quotes_project_company_fk foreign key (company_id, project_id) references public.projects(company_id, id);
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.sales_orders add constraint sales_orders_project_company_fk foreign key (company_id, project_id) references public.projects(company_id, id);
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.purchase_orders add constraint purchase_orders_project_company_fk foreign key (company_id, project_id) references public.projects(company_id, id);
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.finance_transactions add constraint finance_transactions_project_company_fk foreign key (company_id, project_id) references public.projects(company_id, id);
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.invoices add constraint invoices_project_company_fk foreign key (company_id, project_id) references public.projects(company_id, id);
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.stock_movements add constraint stock_movements_project_company_fk foreign key (company_id, project_id) references public.projects(company_id, id);
exception when duplicate_object then null; end $$;

create table if not exists public.project_milestones (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id),
  project_id uuid not null,
  title text not null check (char_length(title) between 3 and 180),
  description text,
  sequence_no integer not null default 0,
  status text not null default 'pending' check (status in ('pending','in_progress','blocked','completed')),
  planned_start date,
  due_date date,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint project_milestones_project_company_fk foreign key (company_id, project_id) references public.projects(company_id,id)
);

create table if not exists public.project_team (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id),
  project_id uuid not null,
  employee_id uuid not null,
  role_on_project text,
  allocation_percent numeric(5,2) not null default 100 check (allocation_percent > 0 and allocation_percent <= 100),
  assigned_from date,
  assigned_until date,
  created_at timestamptz not null default now(),
  constraint project_team_project_company_fk foreign key (company_id, project_id) references public.projects(company_id,id),
  constraint project_team_employee_company_fk foreign key (company_id, employee_id) references public.employees(company_id,id),
  constraint project_team_unique_member unique (project_id, employee_id)
);

create table if not exists public.project_materials (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id),
  project_id uuid not null,
  product_id uuid not null,
  warehouse_id uuid,
  planned_quantity numeric(14,3) not null default 0 check (planned_quantity >= 0),
  reserved_quantity numeric(14,3) not null default 0 check (reserved_quantity >= 0),
  used_quantity numeric(14,3) not null default 0 check (used_quantity >= 0),
  unit_cost numeric(14,2) not null default 0 check (unit_cost >= 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint project_materials_project_company_fk foreign key (company_id, project_id) references public.projects(company_id,id),
  constraint project_materials_product_company_fk foreign key (company_id, product_id) references public.products(company_id,id),
  constraint project_materials_warehouse_company_fk foreign key (company_id, warehouse_id) references public.warehouses(company_id,id)
);

create table if not exists public.project_measurements (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id),
  project_id uuid not null,
  measurement_date date not null default current_date,
  work_description text not null,
  unit text not null default 'un',
  quantity numeric(14,3) not null check (quantity >= 0),
  unit_price numeric(14,2) not null default 0 check (unit_price >= 0),
  amount numeric(14,2) generated always as (quantity * unit_price) stored,
  recorded_by text,
  notes text,
  created_at timestamptz not null default now(),
  constraint project_measurements_project_company_fk foreign key (company_id, project_id) references public.projects(company_id,id)
);

create table if not exists public.project_documents (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id),
  project_id uuid not null,
  document_type text not null default 'other' check (document_type in ('contract','proposal','drawing','photo','report','invoice','receipt','permit','other')),
  file_name text not null,
  storage_path text not null,
  mime_type text,
  file_size_bytes bigint check (file_size_bytes is null or file_size_bytes >= 0),
  description text,
  uploaded_by text,
  created_at timestamptz not null default now(),
  constraint project_documents_project_company_fk foreign key (company_id, project_id) references public.projects(company_id,id)
);

create index if not exists projects_company_status_idx on public.projects(company_id,status);
create index if not exists project_tasks_project_status_idx on public.project_tasks(company_id,project_id,status);
create index if not exists project_milestones_project_due_idx on public.project_milestones(company_id,project_id,due_date);
create index if not exists project_materials_project_idx on public.project_materials(company_id,project_id);
create index if not exists project_documents_project_idx on public.project_documents(company_id,project_id);
create index if not exists finance_transactions_project_idx on public.finance_transactions(company_id,project_id);
create index if not exists stock_movements_project_idx on public.stock_movements(company_id,project_id);

alter table public.project_milestones enable row level security;
alter table public.project_team enable row level security;
alter table public.project_materials enable row level security;
alter table public.project_measurements enable row level security;
alter table public.project_documents enable row level security;

do $$
declare t text;
begin
  foreach t in array array['projects','project_tasks','project_milestones','project_team','project_materials','project_measurements','project_documents'] loop
    execute format('drop policy if exists %I on public.%I', t || '_company_read', t);
    execute format('create policy %I on public.%I for select to authenticated using (exists (select 1 from public.profiles p where p.user_id = (select auth.uid())::text and p.company_id = %I.company_id and p.is_active = true))', t || '_company_read', t, t);
    execute format('drop policy if exists %I on public.%I', t || '_manager_write', t);
    execute format('create policy %I on public.%I for all to authenticated using (exists (select 1 from public.profiles p where p.user_id = (select auth.uid())::text and p.company_id = %I.company_id and p.is_active = true and p.role in (''owner'',''admin'',''manager''))) with check (exists (select 1 from public.profiles p where p.user_id = (select auth.uid())::text and p.company_id = %I.company_id and p.is_active = true and p.role in (''owner'',''admin'',''manager'')))', t || '_manager_write', t, t, t);
  end loop;
end $$;
