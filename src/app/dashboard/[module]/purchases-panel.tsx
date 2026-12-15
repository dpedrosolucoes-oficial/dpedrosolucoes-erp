import type { ReactNode } from "react";

type Supplier = { id: string; name: string };
type Product = { id: string; name: string; sku: string | null; cost_price: string | number };
type Order = { id: string; order_number: string; supplier_name: string | null; status: string; total: string | number; currency: string; order_date: string | Date; expected_date: string | Date | null };

export function PurchasesPanel({ suppliers, products, orders, canWrite, action }: {
  suppliers: Supplier[];
  products: Product[];
  orders: Order[];
  canWrite: boolean;
  action: (formData: FormData) => void | Promise<void>;
}) {
  const money = (value: number) => value.toLocaleString("pt-AO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return <div className="mt-8 grid gap-6">
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Nova encomenda de compra</h2>
      <p className="mt-1 text-sm text-slate-500">O custo unitário é obtido do catálogo de produtos da empresa.</p>
      {!canWrite && <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">O seu perfil não tem permissão para registar compras.</p>}
      {canWrite && <form action={action} className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-medium text-slate-700">Fornecedor<select name="supplier_id" required disabled={!suppliers.length} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal"><option value="">Selecionar fornecedor</option>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
        <label className="grid gap-1 text-sm font-medium text-slate-700">Produto<select name="product_id" required disabled={!products.length} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal"><option value="">Selecionar produto</option>{products.map((p) => <option key={p.id} value={p.id}>{p.name}{p.sku ? ` · ${p.sku}` : ""} — ${money(Number(p.cost_price))} AOA</option>)}</select></label>
        <label className="grid gap-1 text-sm font-medium text-slate-700">Quantidade<input name="quantity" type="number" min="0.001" step="0.001" defaultValue="1" required className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" /></label>
        <label className="grid gap-1 text-sm font-medium text-slate-700">Data prevista<input name="expected_date" type="date" className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" /></label>
        <label className="grid gap-1 text-sm font-medium text-slate-700 sm:col-span-2">Observações<textarea name="notes" rows={2} maxLength={2000} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" /></label>
        <button disabled={!suppliers.length || !products.length} className="rounded-lg bg-blue-700 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-2">Registar encomenda</button>
        {(!suppliers.length || !products.length) && <p className="text-xs text-amber-700 sm:col-span-2">Cadastre pelo menos um fornecedor e um produto antes de criar uma encomenda.</p>}
      </form>}
    </section>
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold text-slate-900">Histórico de encomendas</h2><span className="text-xs text-slate-500">100 mais recentes</span></div>
      {orders.length === 0 ? <p className="mt-4 text-sm text-slate-500">Ainda não existem encomendas de compra.</p> : <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[600px] text-left text-sm"><thead className="border-b text-xs uppercase text-slate-500"><tr><th className="py-3 pr-4">Número</th><th className="py-3 pr-4">Fornecedor</th><th className="py-3 pr-4">Estado</th><th className="py-3 pr-4">Data prevista</th><th className="py-3 text-right">Total</th></tr></thead><tbody className="divide-y divide-slate-100">{orders.map((o) => <tr key={o.id}><td className="py-3 pr-4 font-medium">{o.order_number}</td><td className="py-3 pr-4">{o.supplier_name || "Fornecedor removido"}</td><td className="py-3 pr-4 capitalize">{o.status.replaceAll("_", " ")}</td><td className="py-3 pr-4">{o.expected_date ? new Date(o.expected_date).toLocaleDateString("pt-AO") : "—"}</td><td className="py-3 text-right font-semibold">{money(Number(o.total))} {o.currency}</td></tr>)}</tbody></table></div>}
    </section>
  </div>;
}
