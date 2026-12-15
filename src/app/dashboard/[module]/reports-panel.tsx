import { db } from "@/lib/db";

type SummaryRow = { count: string | number; total: string | number };
type FinanceRow = { transaction_type: string; total: string | number };
type QuoteRow = { status: string; count: string | number; total: string | number };
type StockRow = { movement_type: string; quantity: string | number };

const money = (value: string | number) => `${Number(value || 0).toLocaleString("pt-AO", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} AOA`;

export async function ReportsPanel({ companyId }: { companyId: string }) {
  const [customers, products, sales, purchases, finance, quotes, stock] = await Promise.all([
    db.query("select count(*)::int as count from public.customers where company_id = $1", [companyId]),
    db.query("select count(*)::int as count from public.products where company_id = $1 and is_active = true", [companyId]),
    db.query("select count(*)::int as count, coalesce(sum(total),0) as total from public.sales_orders where company_id = $1 and status <> 'cancelled'", [companyId]),
    db.query("select count(*)::int as count, coalesce(sum(total),0) as total from public.purchase_orders where company_id = $1 and status <> 'cancelled'", [companyId]),
    db.query("select transaction_type, coalesce(sum(amount),0) as total from public.finance_transactions where company_id = $1 and status = 'posted' group by transaction_type", [companyId]),
    db.query("select status, count(*)::int as count, coalesce(sum(total),0) as total from public.quotes where company_id = $1 group by status order by status", [companyId]),
    db.query("select movement_type, coalesce(sum(quantity),0) as quantity from public.stock_movements where company_id = $1 group by movement_type", [companyId]),
  ]);
  const financeRows = finance.rows as FinanceRow[];
  const income = Number(financeRows.find((row) => row.transaction_type === "income")?.total ?? 0);
  const expense = Number(financeRows.find((row) => row.transaction_type === "expense")?.total ?? 0);
  const cards = [
    { label: "Clientes registados", value: Number(customers.rows[0]?.count ?? 0).toLocaleString("pt-AO"), note: "Carteira de clientes" },
    { label: "Produtos ativos", value: Number(products.rows[0]?.count ?? 0).toLocaleString("pt-AO"), note: "Catálogo da empresa" },
    { label: "Encomendas de venda", value: Number((sales.rows[0] as SummaryRow)?.count ?? 0).toLocaleString("pt-AO"), note: money((sales.rows[0] as SummaryRow)?.total ?? 0) },
    { label: "Encomendas de compra", value: Number((purchases.rows[0] as SummaryRow)?.count ?? 0).toLocaleString("pt-AO"), note: money((purchases.rows[0] as SummaryRow)?.total ?? 0) },
  ];
  return (
    <div className="mt-8 space-y-6">
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => <article key={card.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-sm text-slate-500">{card.label}</p><p className="mt-2 text-2xl font-bold text-slate-900">{card.value}</p><p className="mt-1 text-xs text-slate-500">{card.note}</p></article>)}
      </section>
      <section className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-semibold text-slate-900">Resumo financeiro · movimentos lançados</h2>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-emerald-50 p-4"><p className="text-xs text-emerald-800">Receitas</p><p className="mt-2 text-lg font-bold text-emerald-950">{money(income)}</p></div>
            <div className="rounded-xl bg-rose-50 p-4"><p className="text-xs text-rose-800">Despesas</p><p className="mt-2 text-lg font-bold text-rose-950">{money(expense)}</p></div>
          </div>
          <p className="mt-4 text-sm text-slate-600">Saldo dos movimentos registados: <strong className={income - expense >= 0 ? "text-emerald-700" : "text-rose-700"}>{money(income - expense)}</strong></p>
          <p className="mt-2 text-xs text-slate-500">Este indicador considera apenas movimentos financeiros com estado “lançado”.</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-semibold text-slate-900">Estado das cotações</h2>
          {(quotes.rows as QuoteRow[]).length === 0 ? <p className="mt-4 text-sm text-slate-500">Ainda não existem cotações.</p> : <div className="mt-4 divide-y divide-slate-100">{(quotes.rows as QuoteRow[]).map((row) => <div key={row.status} className="flex items-center justify-between gap-3 py-3 text-sm"><span className="capitalize text-slate-600">{row.status === "draft" ? "Rascunho" : row.status === "sent" ? "Enviada" : row.status === "accepted" ? "Aceite" : row.status === "rejected" ? "Rejeitada" : row.status}</span><span className="font-semibold text-slate-900">{row.count} · {money(row.total)}</span></div>)}</div>}
        </article>
      </section>
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-slate-900">Movimentos de inventário</h2>
        {(stock.rows as StockRow[]).length === 0 ? <p className="mt-3 text-sm text-slate-500">Ainda não existem movimentos de stock.</p> : <div className="mt-4 grid gap-3 sm:grid-cols-3">{(stock.rows as StockRow[]).map((row) => <div key={row.movement_type} className="rounded-xl bg-slate-50 p-4"><p className="text-xs capitalize text-slate-500">{row.movement_type === "in" ? "Entradas" : row.movement_type === "out" ? "Saídas" : "Ajustamentos"}</p><p className="mt-2 text-xl font-bold text-slate-900">{Number(row.quantity).toLocaleString("pt-AO")}</p></div>)}</div>}
      </section>
      <p className="text-xs text-slate-500">Relatório consolidado dos dados atualmente registados na empresa. Os valores não substituem demonstrações contabilísticas oficiais.</p>
    </div>
  );
}
