-- Associate public catalogue requests with one ERP tenant.
-- Configure PUBLIC_CATALOG_COMPANY_ID with the UUID of the D.PEDRO SOLUÇÕES company.
alter table public.quotation_requests
  add column if not exists company_id uuid references public.companies(id) on delete cascade;

create index if not exists quotation_requests_company_created_idx
  on public.quotation_requests (company_id, created_at desc);

create index if not exists quotation_request_items_request_created_idx
  on public.quotation_request_items (quotation_id, created_at);
