alter table public.quotation_requests
  add column if not exists request_type text not null default 'quote'
    check (request_type in ('quote','order')),
  add column if not exists fulfillment_mode text not null default 'online'
    check (fulfillment_mode in ('online','loja_fisica','entrega'));
create index if not exists quotation_requests_company_type_created_idx
  on public.quotation_requests(company_id,request_type,created_at desc);
