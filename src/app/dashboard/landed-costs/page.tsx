import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { approveLandedCost } from "./actions";

type CostRow = {
  shipment_id: string; shipment_reference: string; shipment_status: string; review_id: string | null; approved_at: string | null;
  shipment_currency: string; order_currency: string; order_number: string;
  supplier_name: string | null; origin_country: string; destination_location: string;
  freight_cost: string | number; insurance_cost: string | number;
  customs_cost: string | number; local_handling_cost: string | number;
  product_id: string | null; sku: string | null; product_name: string;
  quantity: string | number; received_quantity: string | number;
  unit_cost: string | number; line_value: string | number;
  order_value: string | number; allocated_cost: string | number | null;
  landed_unit_cost: string | number | null;
};

const money = (value: number, currency: string) =>
  new Intl.NumberFormat("pt-AO", { style: "currency", currency, maximumFractionDigits: 2 }).format(value);
const qty = (value: number) => new Intl.NumberFormat("pt-AO", { maximumFractionDigits: 3 }).format(value);

async function companyContext() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  const result = await db.query(
    "select company_id, role, is_active from public.profiles where user_id=$1 limit 1",
    [session.user.id],
  );
  const profile = result.rows[0] as { company_id: string | null; role: string; is_active: boolean } | undefined;
  if (!profile?.is_active || !profile.company_id) redirect("/login?error=inactive");
  if (!["owner", "admin", "manager", "finance", "warehouse"].includes(profile.role)) redirect("/dashboard?error=forbidden");
  return { companyId: profile.company_id };
}

export default async function LandedCostsPage({ searchParams }: { searchParams: Promise<{ approved?: string }> }) {
  const params = await searchParams;
  const { companyId } = await companyContext();
  const result = await db.query(
    `with lines as (
       select sh.id shipment_id, sh.shipment_reference, sh.status shipment_status, lr.id review_id, lr.approved_at,
         sh.currency::text shipment_currency, po.currency::text order_currency,
         po.order_number, coalesce(s.name, 'Fornecedor não indicado') supplier_name,
         sh.origin_country, sh.destination_location,
         sh.freight_cost, sh.insurance_cost, sh.customs_cost, sh.local_handling_cost,
         poi.id item_id, poi.product_id, p.sku, coalesce(p.name, poi.description) product_name,
         poi.quantity, poi.received_quantity, poi.unit_cost,
         coalesce(poi.line_total, poi.quantity * poi.unit_cost) line_value,
         sum(coalesce(poi.line_total, poi.quantity * poi.unit_cost)) over (partition by sh.id) order_value
       from public.import_shipments sh
       join public.purchase_orders po on po.id=sh.purchase_order_id and po.company_id=sh.company_id
       join public.purchase_order_items poi on poi.purchase_order_id=po.id and poi.company_id=po.company_id
       left join public.products p on p.id=poi.product_id and p.company_id=poi.company_id
       left join public.suppliers s on s.id=po.supplier_id and s.company_id=po.company_id
       left join public.import_landed_cost_reviews lr on lr.shipment_id=sh.id and lr.company_id=sh.company_id
       where sh.company_id=$1 and sh.status <> 'cancelled'
     )
     select *, (freight_cost + insurance_cost + customs_cost + local_handling_cost) total_import_cost,
       case when shipment_currency=order_currency and order_value>0
         then (freight_cost + insurance_cost + customs_cost + local_handling_cost) * line_value / order_value
         else null end allocated_cost,
       case when shipment_currency=order_currency and order_value>0 and quantity>0
         then unit_cost + ((freight_cost + insurance_cost + customs_cost + local_handling_cost) * line_value / order_value) / quantity
         else null end landed_unit_cost
     from lines order by shipment_reference desc, product_name asc`,
    [companyId],
  );
  const rows = result.rows as CostRow[];
  const groups = new Map<string, CostRow[]>();
  for (const row of rows) {
    const group = groups.get(row.shipment_id) ?? [];
    group.push(row);
    groups.set(row.shipment_id, group);
  }
  const shipments = Array.from(groups.values());

  return <main className="min-h-screen bg-slate-50 text-slate-900">
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-5">
        <div><p className="text-xs font-bold uppercase tracking-[.2em] text-orange-600">D.PEDRO SOLUÇÕES · CONTROLO DE CUSTOS</p>
          <h1 className="mt-1 text-2xl font-bold">Custo posto em Luanda</h1>
          <p className="mt-1 text-sm text-slate-500">Distribuição estimada dos custos de importação por produto.</p></div>
        <div className="flex flex-wrap gap-2"><Link href="/dashboard/import-logistics" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold">Logística e importação</Link>
          <Link href="/dashboard/inventory" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold">Inventário</Link></div>
      </div>
    </header>
    <div className="mx-auto max-w-7xl space-y-5 px-5 py-8">
      {params.approved && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">Taxas de câmbio guardadas, rateio aprovado e custo médio dos produtos atualizados.</p>}
      <section className="grid gap-3 md:grid-cols-3">
        <article className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs font-semibold uppercase text-slate-500">Expedições com linhas</p><p className="mt-2 text-2xl font-bold">{shipments.length}</p></article>
        <article className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs font-semibold uppercase text-slate-500">Produtos analisados</p><p className="mt-2 text-2xl font-bold">{rows.length}</p></article>
        <article className="rounded-xl border border-amber-200 bg-amber-50 p-4"><p className="text-xs font-semibold uppercase text-amber-800">Critério de distribuição</p><p className="mt-2 text-sm font-semibold text-amber-950">Proporcional ao valor de cada linha de compra</p></article>
      </section>
      <section className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-950">
        <strong>Conversão e aprovação:</strong> introduza a taxa de cada moeda em AOA por 1 unidade da moeda estrangeira. Para AOA, use 1. A aprovação só é permitida depois de toda a encomenda estar recebida. O sistema guarda o rateio, regista auditoria e atualiza o custo médio ponderado dos produtos com unidades recebidas em boas condições. Cada expedição só pode ser aprovada uma vez.
      </section>
      {shipments.length === 0 ? <section className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <h2 className="font-bold">Ainda não existem expedições para calcular</h2><p className="mt-2 text-sm text-slate-500">Registe uma encomenda de compra e associe-lhe uma expedição com os custos de transporte e importação.</p>
        <Link href="/dashboard/import-logistics" className="mt-4 inline-flex rounded-lg bg-orange-600 px-4 py-2 font-semibold text-white">Abrir logística e importação</Link>
      </section> : shipments.map((items) => {
        const first = items[0];
        const total = Number(first.freight_cost) + Number(first.insurance_cost) + Number(first.customs_cost) + Number(first.local_handling_cost);
        const currenciesMatch = first.shipment_currency === first.order_currency;
        return <section key={first.shipment_id} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 p-5">
            <div><p className="text-xs font-bold uppercase tracking-wide text-orange-700">{first.shipment_reference} · {first.shipment_status}</p>
              <h2 className="mt-1 text-lg font-bold">{first.order_number} · {first.supplier_name}</h2>
              <p className="mt-1 text-sm text-slate-500">{first.origin_country} → {first.destination_location}</p></div>
            <div className="text-right"><p className="text-xs text-slate-500">Custos logísticos registados</p><p className="text-xl font-bold tabular-nums">{money(total, first.shipment_currency)}</p>
              <p className="text-xs text-slate-500">Frete + seguro + alfândega + manuseamento</p></div>
          </div>
          {first.review_id ? <p className="border-b border-emerald-200 bg-emerald-50 px-5 py-3 text-sm text-emerald-900">Custo aprovado e aplicado ao custo médio do inventário em {first.approved_at ? new Intl.DateTimeFormat("pt-AO",{dateStyle:"medium"}).format(new Date(first.approved_at)) : "data registada"}.</p> : <p className="border-b border-slate-200 bg-slate-50 px-5 py-3 text-sm text-slate-700">Taxas manuais necessárias: compra em {first.order_currency}; expedição em {first.shipment_currency}. Não utilize uma taxa estimada sem confirmação documental.</p>}
          <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-5 py-3">Produto / SKU</th><th className="px-4 py-3 text-right">Qtd. encomendada</th><th className="px-4 py-3 text-right">Recebida</th><th className="px-4 py-3 text-right">Custo unitário</th><th className="px-4 py-3 text-right">Quota logística</th><th className="px-5 py-3 text-right">Custo unitário posto</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{items.map((item) => <tr key={item.product_id ?? item.product_name}>
              <td className="px-5 py-3"><strong>{item.product_name}</strong><span className="block text-xs text-slate-500">{item.sku || "Sem SKU"}</span></td>
              <td className="px-4 py-3 text-right tabular-nums">{qty(Number(item.quantity))}</td>
              <td className="px-4 py-3 text-right tabular-nums">{qty(Number(item.received_quantity))}</td>
              <td className="px-4 py-3 text-right tabular-nums">{money(Number(item.unit_cost), item.order_currency)}</td>
              <td className="px-4 py-3 text-right tabular-nums">{item.allocated_cost == null ? "—" : money(Number(item.allocated_cost), item.order_currency)}</td>
              <td className="px-5 py-3 text-right font-bold tabular-nums">{item.landed_unit_cost == null ? "—" : money(Number(item.landed_unit_cost), item.order_currency)}</td>
            </tr>)}</tbody>
          </table></div>
          {!first.review_id && <form action={approveLandedCost} className="grid gap-3 border-t border-slate-200 bg-slate-50 p-5 sm:grid-cols-3">
            <input type="hidden" name="shipment_id" value={first.shipment_id}/>
            <label className="grid gap-1 text-sm font-medium">Taxa {first.order_currency} → AOA
              <input required name="purchase_currency_rate_to_aoa" type="number" min="0.00000001" step="0.00000001" defaultValue={first.order_currency === "AOA" ? "1" : ""} placeholder="AOA por 1 unidade" className="rounded-lg border border-slate-300 bg-white px-3 py-2"/>
            </label>
            <label className="grid gap-1 text-sm font-medium">Taxa {first.shipment_currency} → AOA
              <input required name="shipment_currency_rate_to_aoa" type="number" min="0.00000001" step="0.00000001" defaultValue={first.shipment_currency === "AOA" ? "1" : ""} placeholder="AOA por 1 unidade" className="rounded-lg border border-slate-300 bg-white px-3 py-2"/>
            </label>
            <div className="flex items-end"><button className="w-full rounded-lg bg-orange-600 px-4 py-2.5 font-bold text-white hover:bg-orange-700">Aprovar custo e atualizar inventário</button></div>
            <p className="text-xs text-slate-500 sm:col-span-3">A operação é definitiva e não pode ser repetida para esta expedição. Confirme as taxas com os comprovativos cambiais e verifique se todas as linhas da encomenda foram recebidas.</p>
          </form>}
        </section>;
      })}
      <p className="text-xs text-slate-500">Método atual: rateio por valor da linha (valor da linha ÷ valor total da encomenda). A quota logística é distribuída pelo total encomendado, não apenas pelas unidades já recebidas.</p>
    </div>
  </main>;
}
