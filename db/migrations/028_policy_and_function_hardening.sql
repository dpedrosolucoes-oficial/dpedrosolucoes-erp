-- Harden trigger function resolution and reduce permissive policy overlap.
alter function public.set_product_aoa_sale_price() set search_path = public, pg_temp;
alter function public.set_product_sale_price_25() set search_path = public, pg_temp;
alter function public.set_service_aoa_sale_price() set search_path = public, pg_temp;

-- Remove an unused duplicate composite unique constraint; child FKs reference projects_company_id_unique.
alter table public.projects drop constraint if exists projects_company_id_id_unique;

-- Exchange rates: one tenant-scoped read policy and explicit write policies.
drop policy if exists company_exchange_rates_manage on public.company_exchange_rates;
drop policy if exists company_exchange_rates_read on public.company_exchange_rates;
create policy company_exchange_rates_read on public.company_exchange_rates for select to authenticated
using(exists(select 1 from public.profiles p where p.user_id=(select auth.uid())::text and p.company_id=company_exchange_rates.company_id and p.is_active=true));
create policy company_exchange_rates_insert on public.company_exchange_rates for insert to authenticated
with check(exists(select 1 from public.profiles p where p.user_id=(select auth.uid())::text and p.company_id=company_exchange_rates.company_id and p.is_active=true and p.role in ('owner','admin')));
create policy company_exchange_rates_update on public.company_exchange_rates for update to authenticated
using(exists(select 1 from public.profiles p where p.user_id=(select auth.uid())::text and p.company_id=company_exchange_rates.company_id and p.is_active=true and p.role in ('owner','admin')))
with check(exists(select 1 from public.profiles p where p.user_id=(select auth.uid())::text and p.company_id=company_exchange_rates.company_id and p.is_active=true and p.role in ('owner','admin')));
create policy company_exchange_rates_delete on public.company_exchange_rates for delete to authenticated
using(exists(select 1 from public.profiles p where p.user_id=(select auth.uid())::text and p.company_id=company_exchange_rates.company_id and p.is_active=true and p.role in ('owner','admin')));

-- Testimonials: public only sees explicitly authorised publications; company staff can review their own drafts.
drop policy if exists testimonials_public_read on public.customer_testimonials;
drop policy if exists testimonials_company_manage on public.customer_testimonials;
create policy testimonials_read on public.customer_testimonials for select to anon,authenticated
using((is_published=true and permission_confirmed=true) or exists(select 1 from public.profiles p where p.user_id=(select auth.uid())::text and p.company_id=customer_testimonials.company_id and p.is_active=true));
create policy testimonials_insert on public.customer_testimonials for insert to authenticated
with check(exists(select 1 from public.profiles p where p.user_id=(select auth.uid())::text and p.company_id=customer_testimonials.company_id and p.is_active=true and p.role in ('owner','admin','manager')));
create policy testimonials_update on public.customer_testimonials for update to authenticated
using(exists(select 1 from public.profiles p where p.user_id=(select auth.uid())::text and p.company_id=customer_testimonials.company_id and p.is_active=true and p.role in ('owner','admin','manager')))
with check(exists(select 1 from public.profiles p where p.user_id=(select auth.uid())::text and p.company_id=customer_testimonials.company_id and p.is_active=true and p.role in ('owner','admin','manager')));
create policy testimonials_delete on public.customer_testimonials for delete to authenticated
using(exists(select 1 from public.profiles p where p.user_id=(select auth.uid())::text and p.company_id=customer_testimonials.company_id and p.is_active=true and p.role in ('owner','admin','manager')));

-- Software packages: public sees verified, active packages; company managers can see and maintain drafts.
drop policy if exists software_packages_public_read on public.software_packages;
drop policy if exists software_packages_company_read on public.software_packages;
drop policy if exists software_packages_manage on public.software_packages;
create policy software_packages_read on public.software_packages for select to anon,authenticated
using((is_active=true and price_verified=true) or exists(select 1 from public.profiles p where p.user_id=(select auth.uid())::text and p.company_id=software_packages.company_id and p.is_active=true));
create policy software_packages_insert on public.software_packages for insert to authenticated
with check(exists(select 1 from public.profiles p where p.user_id=(select auth.uid())::text and p.company_id=software_packages.company_id and p.is_active=true and p.role in ('owner','admin','manager')));
create policy software_packages_update on public.software_packages for update to authenticated
using(exists(select 1 from public.profiles p where p.user_id=(select auth.uid())::text and p.company_id=software_packages.company_id and p.is_active=true and p.role in ('owner','admin','manager')))
with check(exists(select 1 from public.profiles p where p.user_id=(select auth.uid())::text and p.company_id=software_packages.company_id and p.is_active=true and p.role in ('owner','admin','manager')));
create policy software_packages_delete on public.software_packages for delete to authenticated
using(exists(select 1 from public.profiles p where p.user_id=(select auth.uid())::text and p.company_id=software_packages.company_id and p.is_active=true and p.role in ('owner','admin','manager')));
