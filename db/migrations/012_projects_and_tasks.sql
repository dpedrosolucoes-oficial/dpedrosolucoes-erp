-- Project portfolio and task tracking for the D.PEDRO SOLUÇÕES ERP.
-- All access is server-mediated; keep RLS enabled without broad public policies.
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  code text not null,
  name text not null check (char_length(name) between 3 and 180),
  description text,
  client_id uuid,
  status text not null default 'planning'
    check (status in ('planning','active','on_hold','completed','cancelled')),
  priority text not null default 'normal'
    check (priority in ('low','normal','high','urgent')),
  start_date date,
  due_date date,
  budget numeric(14,2) not null default 0 check (budget >= 0),
  currency char(3) not null default 'AOA',
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint projects_company_code_unique unique (company_id, code),
  constraint projects_company_id_unique unique (company_id, id),
  constraint projects_client_company_fk foreign key (company_id, client_id)
    references public.customers(company_id, id),
  constraint projects_date_range_check check (due_date is null or start_date is null or due_date >= start_date)
);

create table if not exists public.project_tasks (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  project_id uuid not null,
  title text not null check (char_length(title) between 3 and 180),
  description text,
  status text not null default 'todo'
    check (status in ('todo','in_progress','blocked','done')),
  priority text not null default 'normal'
    check (priority in ('low','normal','high','urgent')),
  due_date date,
  assigned_to text,
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint project_tasks_project_company_fk foreign key (company_id, project_id)
    references public.projects(company_id, id) on delete cascade
);

create index if not exists idx_projects_company_status_due
  on public.projects(company_id, status, due_date);
create index if not exists idx_project_tasks_company_project_status
  on public.project_tasks(company_id, project_id, status, due_date);
create index if not exists idx_project_tasks_assigned_to
  on public.project_tasks(company_id, assigned_to) where assigned_to is not null;

alter table public.projects enable row level security;
alter table public.project_tasks enable row level security;
comment on table public.projects is 'Carteira de projetos da empresa; acesso mediado pelo servidor ERP.';
comment on table public.project_tasks is 'Tarefas associadas a projetos; acesso mediado pelo servidor ERP.';
