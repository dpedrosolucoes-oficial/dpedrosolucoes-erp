-- Keep product sale price synchronized with cost at the fixed 25% markup.
create or replace function public.set_product_sale_price_25()
returns trigger
language plpgsql
as $$
begin
  new.markup_percent := 25;
  new.sale_price := round(new.cost_price * 1.25, 2);
  return new;
end;
$$;
drop trigger if exists products_apply_fixed_markup on public.products;
create trigger products_apply_fixed_markup
before insert or update of cost_price, markup_percent
on public.products
for each row execute function public.set_product_sale_price_25();
