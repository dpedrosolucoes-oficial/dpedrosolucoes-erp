import { db } from "@/lib/db";

type DayRow = {
  day: string | Date;
  sales: number | string;
  quotes: number | string;
  purchases: number | string;
  finance: number | string;
  stock: number | string;
  projects: number | string;
  products: number | string;
  services: number | string;
};
type MetricRow = {
  sales: number | string;
  quotes: number | string;
  purchases: number | string;
  finance: number | string;
  stock: number | string;
  projects: number | string;
  customers: number | string;
  products: number | string;
  services: number | string;
};
type ActivityRow = { occurred_at: string | Date; kind: string; label: string; detail: string | null };

const series = [
  { key: "sales", label: "Vendas", color: "#2563eb" },
  { key: "quotes", label: "Orçamentos", color: "#7c3aed" },
  { key: "purchases", label: "Compras", color: "#d97706" },
  { key: "finance", label: "Finanças", color: "#059669" },
  { key: "stock", label: "Stock", color: "#0891b2" },
  { key: "projects", label: "Projetos", color: "#db2777" },
  { key: "products", label: "Produtos", color: "#4f46e5" },
  { key: "services", label: "Serviços", color: "#65a30d" },
] as const;

const number = (value: number | string) => Number(value) || 0;
const dateLabel = (value: string | Date) =>
  new Date(value).toLocaleDateString("pt-AO", { day: "2-digit", month: "2-digit" });

export async function AdminActivityPanel({ companyId }: { companyId: string }) {
  const [dailyResult, metricResult, activityResult] = await Promise.all([
    db.query<DayRow>(
      `with days as (
         select generate_series(current_date - interval '13 days', current_date, interval '1 day')::date as day
       ), events as (
         select created_at::date as day, 'sales'::text as kind from public.sales_orders where company_id=$1 and created_at >= current_date - interval '13 days'
         union all select created_at::date, 'quotes' from public.quotation_requests where company_id=$1 and created_at >= current_date - interval '13 days'
         union all select created_at::date, 'purchases' from public.purchase_orders where company_id=$1 and created_at >= current_date - interval '13 days'
         union all select created_at::date, 'finance' from public.finance_transactions where company_id=$1 and created_at >= current_date - interval '13 days'
         union all select created_at::date, 'stock' from public.stock_movements where company_id=$1 and created_at >= current_date - interval '13 days'
         union all select created_at::date, 'projects' from public.projects where company_id=$1 and created_at >= current_date - interval '13 days'
         union all select created_at::date, 'products' from public.products where company_id=$1 and created_at >= current_date - interval '13 days'
         union all select created_at::date, 'services' from public.services where company_id=$1 and created_at >= current_date - interval '13 days'
       )
       select d.day,
         count(e.day) filter (where e.kind='sales')::int as sales,
         count(e.day) filter (where e.kind='quotes')::int as quotes,
         count(e.day) filter (where e.kind='purchases')::int as purchases,
         count(e.day) filter (where e.kind='finance')::int as finance,
         count(e.day) filter (where e.kind='stock')::int as stock,
         count(e.day) filter (where e.kind='projects')::int as projects,
         count(e.day) filter (where e.kind='products')::int as products,
         count(e.day) filter (where e.kind='services')::int as services
       from days d left join events e on e.day=d.day
       group by d.day order by d.day`,
      [companyId],
    ),
    db.query<MetricRow>(
      `select
        (select count(*) from public.sales_orders where company_id=$1)::int as sales,
        (select count(*) from public.quotation_requests where company_id=$1)::int as quotes,
        (select count(*) from public.purchase_orders where company_id=$1)::int as purchases,
        (select count(*) from public.finance_transactions where company_id=$1)::int as finance,
        (select count(*) from public.stock_movements where company_id=$1)::int as stock,
        (select count(*) from public.projects where company_id=$1)::int as projects,
        (select count(*) from public.customers where company_id=$1)::int as customers,
        (select count(*) from public.products where company_id=$1 and is_active=true)::int as products,
        (select count(*) from public.services where company_id=$1 and is_active=true)::int as services`,
      [companyId],
    ),
    db.query<ActivityRow>(
      `select occurred_at, kind, label, detail from (
         select created_at as occurred_at, 'Venda'::text as kind, coalesce(order_number,'Pedido de venda') as label, status as detail from public.sales_orders where company_id=$1
         union all select created_at, 'Orçamento', coalesce(reference,'Pedido de orçamento'), status from public.quotation_requests where company_id=$1
         union all select created_at, 'Compra', coalesce(order_number,'Ordem de compra'), status from public.purchase_orders where company_id=$1
         union all select created_at, 'Finanças', coalesce(description,'Movimento financeiro'), transaction_type from public.finance_transactions where company_id=$1
         union all select created_at, 'Stock', movement_type, quantity::text from public.stock_movements where company_id=$1
         union all select created_at, 'Projeto', name, status from public.projects where company_id=$1
         union all select created_at, 'Cliente', name, email from public.customers where company_id=$1
         union all select created_at, 'Produto', name, sku from public.products where company_id=$1
         union all select created_at, 'Serviço', name, service_code from public.services where company_id=$1
       ) recent order by occurred_at desc limit 8`,
      [companyId],
    ),
  ]);

  const daily = dailyResult.rows;
  const metrics = metricResult.rows[0];
  const activity = activityResult.rows;
  const maxTotal = Math.max(1, ...daily.map((day) => series.reduce((sum, item) => sum + number(day[item.key]), 0)));
  const chartHeight = 150;
  const chartBottom = 184;
  const barWidth = 22;
  const step = 700 / Math.max(1, daily.length);
  const totalEvents = daily.reduce((sum, day) => sum + series.reduce((rowSum, item) => rowSum + number(day[item.key]), 0), 0);

  return (
    <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-blue-700">Painel do administrador</p>
          <h2 className="mt-1 text-xl font-bold text-slate-900">Atividade real da empresa</h2>
          <p className="mt-1 text-sm text-slate-500">Movimentos registados na base de dados · últimos 14 dias</p>
        </div>
        <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-600">Atualizado ao abrir a página</span>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
        {[
          ["Vendas", metrics?.sales ?? 0],
          ["Orçamentos", metrics?.quotes ?? 0],
          ["Compras", metrics?.purchases ?? 0],
          ["Finanças", metrics?.finance ?? 0],
          ["Mov. stock", metrics?.stock ?? 0],
          ["Projetos", metrics?.projects ?? 0],
          ["Clientes", metrics?.customers ?? 0],
          ["Produtos ativos", metrics?.products ?? 0],
          ["Serviços ativos", metrics?.services ?? 0],
        ].map(([label, value]) => (
          <div key={String(label)} className="rounded-xl bg-slate-50 p-3">
            <p className="text-[11px] font-medium text-slate-500">{label}</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">{number(value as number | string).toLocaleString("pt-AO")}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(260px,1fr)]">
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-slate-800">Atividade diária por módulo</h3>
          <div className="mt-3 overflow-hidden rounded-xl border border-slate-100 bg-slate-50 p-2 sm:p-4">
            <svg viewBox="0 0 720 220" role="img" aria-label="Gráfico de atividades reais diárias dos últimos 14 dias" className="h-auto w-full">
              {[0, 1, 2, 3].map((tick) => {
                const y = chartBottom - (tick / 3) * chartHeight;
                return <g key={tick}><line x1="12" y1={y} x2="708" y2={y} stroke="#e2e8f0" strokeDasharray="4 5" /><text x="4" y={y - 5} fontSize="10" fill="#64748b">{Math.round((maxTotal * tick) / 3)}</text></g>;
              })}
              {daily.map((day, index) => {
                let y = chartBottom;
                const x = 28 + index * step + (step - barWidth) / 2;
                return <g key={String(day.day)}>
                  {series.map((item) => {
                    const amount = number(day[item.key]);
                    const height = (amount / maxTotal) * chartHeight;
                    y -= height;
                    return amount > 0 ? <rect key={item.key} x={x} y={y} width={barWidth} height={height} rx="3" fill={item.color}><title>{item.label}: {amount}</title></rect> : null;
                  })}
                  {index % 2 === 0 || index === daily.length - 1 ? <text x={x + barWidth / 2} y="205" textAnchor="middle" fontSize="10" fill="#64748b">{dateLabel(day.day)}</text> : null}
                </g>;
              })}
            </svg>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 px-2">
              {series.map((item) => <span key={item.key} className="inline-flex items-center gap-1.5 text-xs text-slate-600"><span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: item.color }} />{item.label}</span>)}
            </div>
          </div>
          {totalEvents === 0 && <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">Ainda não existem movimentos comerciais ou operacionais registados nos últimos 14 dias. O gráfico mostra zero em vez de inventar atividades; será preenchido automaticamente quando os módulos forem utilizados.</p>}
        </div>

        <div>
          <h3 className="text-sm font-bold text-slate-800">Registos recentes</h3>
          <div className="mt-3 space-y-2">
            {activity.length === 0 ? <p className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-500">Ainda não há atividades registadas. Quando forem criadas vendas, clientes, produtos, compras, movimentos de stock, serviços ou projetos, aparecerão aqui.</p> : activity.map((item, index) => (
              <div key={index} className="flex items-start justify-between gap-3 rounded-lg border border-slate-100 p-3">
                <div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-800">{item.label}</p><p className="mt-0.5 text-xs text-slate-500">{item.kind}{item.detail ? " · " + item.detail : ""}</p></div>
                <time className="shrink-0 text-[11px] text-slate-400">{new Date(item.occurred_at).toLocaleDateString("pt-AO")}</time>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
