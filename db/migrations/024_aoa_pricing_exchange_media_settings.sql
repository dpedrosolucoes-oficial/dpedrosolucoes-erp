-- AOA-first commercial display while preserving supplier/source currency and original costs.
create table if not exists public.company_exchange_rates (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  currency char(3) not null,
  rate_to_aoa numeric(18,6) not null check (rate_to_aoa > 0),
  source text not null,
  effective_date date not null,
  approved_by text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique(company_id,currency,effective_date)
);
create index if not exists company_exchange_rates_current_idx
  on public.company_exchange_rates(company_id,currency,is_active,effective_date desc);
alter table public.company_exchange_rates enable row level security;
drop policy if exists company_exchange_rates_read on public.company_exchange_rates;
create policy company_exchange_rates_read on public.company_exchange_rates for select to authenticated
using (exists(select 1 from public.profiles p where p.user_id=(select auth.uid())::text and p.company_id=company_exchange_rates.company_id and p.is_active=true));
drop policy if exists company_exchange_rates_manage on public.company_exchange_rates;
create policy company_exchange_rates_manage on public.company_exchange_rates for all to authenticated
using (exists(select 1 from public.profiles p where p.user_id=(select auth.uid())::text and p.company_id=company_exchange_rates.company_id and p.is_active=true and p.role in ('owner','admin')))
with check (exists(select 1 from public.profiles p where p.user_id=(select auth.uid())::text and p.company_id=company_exchange_rates.company_id and p.is_active=true and p.role in ('owner','admin')));

alter table public.products
  add column if not exists sale_price_aoa numeric(18,2),
  add column if not exists fx_rate_to_aoa numeric(18,6),
  add column if not exists fx_rate_date date,
  add column if not exists image_url text,
  add column if not exists video_url text,
  add column if not exists manufacturer text,
  add column if not exists product_origin text;

alter table public.services
  add column if not exists sale_price_aoa numeric(18,2),
  add column if not exists fx_rate_to_aoa numeric(18,6),
  add column if not exists fx_rate_date date,
  add column if not exists image_url text,
  add column if not exists video_url text;

alter table public.companies
  add column if not exists business_address text,
  add column if not exists business_phone text,
  add column if not exists business_email text,
  add column if not exists website_url text,
  add column if not exists logo_url text,
  add column if not exists timezone text not null default 'Africa/Luanda';

create table if not exists public.customer_testimonials (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  customer_name text not null,
  customer_company text,
  title text,
  testimonial text not null,
  media_url text,
  media_type text not null default 'text' check (media_type in ('text','image','video')),
  related_product text,
  related_service text,
  permission_confirmed boolean not null default false,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.customer_testimonials enable row level security;
drop policy if exists testimonials_public_read on public.customer_testimonials;
create policy testimonials_public_read on public.customer_testimonials for select to anon,authenticated
using (is_published=true and permission_confirmed=true);
drop policy if exists testimonials_company_manage on public.customer_testimonials;
create policy testimonials_company_manage on public.customer_testimonials for all to authenticated
using (exists(select 1 from public.profiles p where p.user_id=(select auth.uid())::text and p.company_id=customer_testimonials.company_id and p.is_active=true and p.role in ('owner','admin','manager')))
with check (exists(select 1 from public.profiles p where p.user_id=(select auth.uid())::text and p.company_id=customer_testimonials.company_id and p.is_active=true and p.role in ('owner','admin','manager')));

create or replace function public.set_product_aoa_sale_price()
returns trigger language plpgsql as $$
declare v_rate numeric(18,6); v_date date;
begin
  new.markup_percent := 25;
  new.sale_price := round(new.cost_price * 1.25, 2);
  if new.currency = 'AOA' then
    v_rate := 1; v_date := current_date;
  else
    select r.rate_to_aoa,r.effective_date into v_rate,v_date
    from public.company_exchange_rates r
    where r.company_id=new.company_id and r.currency=new.currency and r.is_active=true
      and r.effective_date <= current_date
    order by r.effective_date desc limit 1;
  end if;
  new.fx_rate_to_aoa := v_rate;
  new.fx_rate_date := v_date;
  new.sale_price_aoa := case when v_rate is null then null else round(new.cost_price * 1.25 * v_rate,2) end;
  return new;
end $$;
drop trigger if exists products_apply_fixed_markup on public.products;
create trigger products_apply_fixed_markup
before insert or update of cost_price, currency, markup_percent, company_id
on public.products for each row execute function public.set_product_aoa_sale_price();

create or replace function public.set_service_aoa_sale_price()
returns trigger language plpgsql as $$
declare v_rate numeric(18,6); v_date date;
begin
  new.markup_percent := 25;
  if new.cost_price is null then
    new.sale_price_aoa := null; new.fx_rate_to_aoa := null; new.fx_rate_date := null;
    return new;
  end if;
  if new.currency = 'AOA' then
    v_rate := 1; v_date := current_date;
  else
    select r.rate_to_aoa,r.effective_date into v_rate,v_date
    from public.company_exchange_rates r
    where r.company_id=new.company_id and r.currency=new.currency and r.is_active=true
      and r.effective_date <= current_date
    order by r.effective_date desc limit 1;
  end if;
  new.fx_rate_to_aoa := v_rate;
  new.fx_rate_date := v_date;
  new.sale_price_aoa := case when v_rate is null then null else round(new.cost_price * 1.25 * v_rate,2) end;
  return new;
end $$;
drop trigger if exists services_apply_aoa_price on public.services;
create trigger services_apply_aoa_price
before insert or update of cost_price, currency, markup_percent, company_id
on public.services for each row execute function public.set_service_aoa_sale_price();

-- Seed only the published BNA reference rates found for 16 December 2026.
insert into public.company_exchange_rates(company_id,currency,rate_to_aoa,source,effective_date,is_active)
select c.id,v.currency,v.rate,'BNA - taxa de referência publicada',date '2026-12-16',true
from public.companies c
cross join (values ('USD'::char(3),913::numeric),('EUR'::char(3),977::numeric)) v(currency,rate)
where c.trade_name='D.PEDRO SOLUÇÕES'
on conflict(company_id,currency,effective_date) do update
set rate_to_aoa=excluded.rate_to_aoa,source=excluded.source,is_active=true;

update public.products set cost_price=cost_price;
update public.services set cost_price=cost_price;
