type Supplier = { id: string; name: string };
type Product = { id: string; name: string; sku: string | null; cost_price: string | number; currency:string };
type Warehouse = { id:string; name:string };
type Order = { id: string; order_number: string; supplier_name: string | null; status: string; total: string | number; currency: string; order_date: string | Date; expected_date: string | Date | null; product_name:string; quantity:string|number; received_quantity:string|number };
export function PurchasesPanel({ suppliers, products, orders, warehouses, canWrite, canReceive, action, receiveAction }: {
  suppliers: Supplier[]; products: Product[]; orders: Order[]; warehouses:Warehouse[];
  canWrite: boolean; canReceive:boolean;
  action: (formData: FormData) => void | Promise<void>;
  receiveAction:(formData:FormData)=>void|Promise<void>;
}) {
  const money = (value: number) => value.toLocaleString("pt-AO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return <div className="mt-8 grid gap-6">
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Nova encomenda de compra</h2>
      <p className="mt-1 text-sm text-slate-500">O custo unitário é obtido do catálogo de produtos da empresa.</p>
      {!canWrite && <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">O seu perfil não tem permissão para registar compras.</p>}
      {canWrite && <form action={action} className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-medium text-slate-700">Fornecedor<select name="supplier_id" required disabled={!suppliers.length} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal"><option value="">Selecionar fornecedor</option>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
        <label className="grid gap-1 text-sm font-medium text-slate-700">Produto<select name="product_id" required disabled={!products.length} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal"><option value="">Selecionar produto</option>{products.map((p) => <option key={p.id} value={p.id}>{p.name}{p.sku ? " · " + p.sku : ""} — {new Intl.NumberFormat("pt-AO",{style:"currency",currency:p.currency||"AOA",minimumFractionDigits:2}).format(Number(p.cost_price))}</option>)}</select></label>
        <label className="grid gap-1 text-sm font-medium text-slate-700">Quantidade<input name="quantity" type="number" min="0.001" step="0.001" defaultValue="1" required className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" /></label>
        <label className="grid gap-1 text-sm font-medium text-slate-700">Data prevista<input name="expected_date" type="date" className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" /></label>
        <label className="grid gap-1 text-sm font-medium text-slate-700 sm:col-span-2">Observações<textarea name="notes" rows={2} maxLength={2000} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" /></label>
        <button disabled={!suppliers.length || !products.length} className="rounded-lg bg-blue-700 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-2">Registar encomenda</button>
        {(!suppliers.length || !products.length) && <p className="text-xs text-amber-700 sm:col-span-2">Cadastre pelo menos um fornecedor e um produto antes de criar uma encomenda.</p>}
      </form>}
    </section>
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold text-slate-900">Histórico e receção de encomendas</h2><span className="text-xs text-slate-500">100 mais recentes</span></div>
      {orders.length === 0 ? <p className="mt-4 text-sm text-slate-500">Ainda não existem encomendas de compra.</p> : <div className="mt-4 space-y-3">{orders.map((o) => {
        const remaining=Math.max(0,Number(o.quantity)-Number(o.received_quantity));
        return <article key={o.id} className="rounded-xl border border-slate-200 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-semibold text-slate-900">{o.order_number} · {o.supplier_name||"Fornecedor removido"}</p><p className="mt-1 text-sm text-slate-600">{o.product_name} · Encomendado: {Number(o.quantity).toLocaleString("pt-AO")} · Recebido: {Number(o.received_quantity).toLocaleString("pt-AO")} · Pendente: {remaining.toLocaleString("pt-AO")}</p><p className="mt-1 text-xs text-slate-500">Previsão: {o.expected_date?new Date(o.expected_date).toLocaleDateString("pt-AO"):"—"}</p></div><div className="text-right"><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold capitalize">{o.status.replaceAll("_"," ")}</span><p className="mt-2 text-sm font-bold">{money(Number(o.total))} {o.currency}</p></div></div>
          {canReceive && remaining>0 && !["cancelled","received"].includes(o.status) && <form action={receiveAction} className="mt-4 grid gap-2 rounded-lg bg-slate-50 p-3 sm:grid-cols-3"><input type="hidden" name="purchase_order_id" value={o.id}/><label className="grid gap-1 text-xs font-medium text-slate-700">Quantidade recebida<input name="quantity" type="number" min="0.001" max={remaining} step="0.001" defaultValue={remaining} required className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal"/></label><label className="grid gap-1 text-xs font-medium text-slate-700">Armazém<select name="warehouse_id" className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal"><option value="">Sem armazém</option>{warehouses.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</select></label><label className="grid gap-1 text-xs font-medium text-slate-700">Observações<input name="notes" maxLength={1000} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal"/></label><button className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white sm:col-span-3">Registar receção e atualizar stock</button></form>}
        </article>;
      })}</div>}
    </section>
  </div>;
}
