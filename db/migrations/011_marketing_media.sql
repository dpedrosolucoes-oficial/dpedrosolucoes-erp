-- Marketing media for the public D.PEDRO SOLUÇÕES website.
-- Videos are stored by URL (YouTube, Vimeo or HTTPS MP4); binary upload/storage is a separate deployment task.
create table if not exists public.marketing_media (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 160),
  description text,
  provider text not null check (provider in ('youtube','vimeo','mp4')),
  media_url text not null,
  poster_url text,
  is_published boolean not null default false,
  sort_order integer not null default 0,
  starts_at timestamptz,
  ends_at timestamptz,
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint marketing_media_schedule_check check (ends_at is null or starts_at is null or ends_at > starts_at)
);
create index if not exists idx_marketing_media_public
  on public.marketing_media(company_id, is_published, sort_order, created_at desc);
alter table public.marketing_media enable row level security;
comment on table public.marketing_media is
  'Vídeos e campanhas do website. Acesso exclusivamente pelo servidor; não criar políticas públicas genéricas.';
