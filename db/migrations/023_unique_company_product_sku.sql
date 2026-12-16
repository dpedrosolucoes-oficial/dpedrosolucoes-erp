-- Enforce one SKU per company while allowing products without an assigned SKU.
create unique index if not exists products_company_sku_unique_idx
  on public.products(company_id,sku) where sku is not null;
