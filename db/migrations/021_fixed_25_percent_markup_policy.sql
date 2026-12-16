-- Business rule: keep the configured 25% cost uplift fixed for all catalogue products and services.
do $$
declare r record;
begin
  for r in
    select conname from pg_constraint
    where conrelid='public.products'::regclass and contype='c'
      and pg_get_constraintdef(oid) ilike '%markup_percent%'
  loop execute format('alter table public.products drop constraint %I',r.conname); end loop;
  for r in
    select conname from pg_constraint
    where conrelid='public.services'::regclass and contype='c'
      and pg_get_constraintdef(oid) ilike '%markup_percent%'
  loop execute format('alter table public.services drop constraint %I',r.conname); end loop;
end $$;
alter table public.products add constraint products_markup_fixed_25 check(markup_percent=25);
alter table public.services add constraint services_markup_fixed_25 check(markup_percent=25);
alter table public.products alter column markup_percent set default 25;
alter table public.services alter column markup_percent set default 25;
