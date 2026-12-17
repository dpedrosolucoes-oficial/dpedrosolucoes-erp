insert into public.company_exchange_rates(company_id,currency,rate_to_aoa,source,effective_date,is_active)
select c.id,v.currency,v.rate,'Referência BNA publicada em 16/12/2026; fonte de consulta Bora/Mambo',date '2026-12-16',true
from public.companies c
cross join (values
 ('GBP'::char(3),1163.65::numeric),
 ('ZAR'::char(3),51.61::numeric),
 ('BRL'::char(3),158.07::numeric),
 ('CNY'::char(3),136.06::numeric),
 ('AED'::char(3),248.57::numeric),
 ('CAD'::char(3),631.53::numeric),
 ('CHF'::char(3),1047.62::numeric)
) v(currency,rate)
where c.id='8fc10325-339d-4369-a048-f13599fc001a'
on conflict(company_id,currency,effective_date) do update
set rate_to_aoa=excluded.rate_to_aoa,source=excluded.source,is_active=true;
