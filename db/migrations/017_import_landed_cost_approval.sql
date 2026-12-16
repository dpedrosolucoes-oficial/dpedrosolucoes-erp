-- Persist the approved FX rates and landed-cost allocations per import shipment.
create table public.import_landed_cost_reviews (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null references public.companies(id) on delete cascade,
 shipment_id uuid not null,
 purchase_currency_rate_to_aoa numeric(20,8) not null check (purchase_currency_rate_to_aoa > 0),
 shipment_currency_rate_to_aoa numeric(20,8) not null check (shipment_currency_rate_to_aoa > 0),
 status text not null default 'approved' check (status in ('approved')),
 created_by text not null,
 approved_at timestamptz not null default now(),
 created_at timestamptz not null default now(),
 unique(company_id, id),
 unique(company_id, shipment_id),
 foreign key(company_id, shipment_id) references public.import_shipments(company_id, id) on delete restrict
);
create table public.import_landed_cost_allocations (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null references public.companies(id) on delete cascade,
 review_id uuid not null,
 purchase_order_item_id uuid not null references public.purchase_order_items(id) on delete restrict,
 product_id uuid,
 order_line_value_aoa numeric(20,4) not null check(order_line_value_aoa >= 0),
 allocated_logistics_cost_aoa numeric(20,4) not null check(allocated_logistics_cost_aoa >= 0),
 good_received_quantity numeric(20,4) not null check(good_received_quantity >= 0),
 landed_unit_cost_aoa numeric(20,6) not null check(landed_unit_cost_aoa >= 0),
 previous_average_cost_aoa numeric(20,6),
 new_average_cost_aoa numeric(20,6),
 created_at timestamptz not null default now(),
 unique(company_id, review_id, purchase_order_item_id),
 foreign key(company_id, review_id) references public.import_landed_cost_reviews(company_id, id) on delete cascade,
 foreign key(company_id, product_id) references public.products(company_id, id) on delete restrict
);
create index import_landed_cost_reviews_company_date_idx on public.import_landed_cost_reviews(company_id, approved_at desc);
create index import_landed_cost_allocations_company_product_idx on public.import_landed_cost_allocations(company_id, product_id);
alter table public.import_landed_cost_reviews enable row level security;
alter table public.import_landed_cost_allocations enable row level security;
comment on table public.import_landed_cost_reviews is 'Aprovação auditável de taxa cambial e custo posto de importações em AOA.';
comment on table public.import_landed_cost_allocations is 'Rateio por linha de compra e custo médio ponderado aplicado ao produto.';
