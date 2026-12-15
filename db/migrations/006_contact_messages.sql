-- Mensagens enviadas pelo formulário público de contactos.
-- Não guarda credenciais nem associa automaticamente uma mensagem a uma empresa.
create table if not exists public.contact_messages (
  id bigint generated always as identity primary key,
  name varchar(120) not null,
  company_name varchar(160),
  email varchar(254) not null,
  phone varchar(40),
  subject varchar(100) not null,
  message text not null,
  status varchar(20) not null default 'new'
    check (status in ('new', 'in_review', 'answered', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists contact_messages_created_at_idx
  on public.contact_messages (created_at desc);

create index if not exists contact_messages_status_idx
  on public.contact_messages (status, created_at desc);

comment on table public.contact_messages is
  'Pedidos recebidos através do formulário público de contactos da D.PEDRO SOLUÇÕES.';
