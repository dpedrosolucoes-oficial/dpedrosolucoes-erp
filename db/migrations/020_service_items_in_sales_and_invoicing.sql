-- Allow a priced service from the service catalogue to be used in quotes and invoices.
alter table public.services add constraint services_company_id_id_unique unique(company_id,id);
alter table public.quote_items add column if not exists service_id uuid;
do $$ begin
  alter table public.quote_items add constraint quote_items_service_id_fk
    foreign key(service_id) references public.services(id) on delete set null;
exception when duplicate_object then null; end $$;
alter table public.invoice_items add column if not exists service_id uuid;
do $$ begin
  alter table public.invoice_items add constraint invoice_items_service_company_fk
    foreign key(company_id,service_id) references public.services(company_id,id) on delete set null (service_id);
exception when duplicate_object then null; end $$;
create index if not exists quote_items_service_idx on public.quote_items(service_id) where service_id is not null;
create index if not exists invoice_items_service_idx on public.invoice_items(company_id,service_id) where service_id is not null;
