import { createStockMovement, createWarehouse } from "./actions";

type ProductOption = { id: string; name: string; sku: string | null };
type WarehouseOption = { id: string; name: string };
type StockBalance = { product_id: string; product_name: string; sku: string | null; warehouse_name: string | null; quantity: string | number };

export function InventoryPanel({ products, warehouses, balances, canWrite }: {
  products: ProductOption[];
  warehouses: WarehouseOption[];
  balances: StockBalance[];
  canWrite: boolean;
}) {
  return (
    <div className="mt-8 grid gap-6">
      {!canWrite && <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">O seu perfil não tem permissões para registar movimentos de stock.</p>}
      {canWrite && <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Criar armazém</h2>
          <p className="mt-1 text-xs text-slate-500">Adicione um local de armazenamento à empresa.</p>
          <form action={createWarehouse} className="mt-4 grid gap-3">
            <label className="grid gap-1 text-sm font-medium text-slate-700">Nome do armazém<input name="name" required minLength={2} maxLength={160} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" placeholder="Armazém principal" /></label>
            <label className="grid gap-1 text-sm font-medium text-slate-700">Localização<input name="location" maxLength={300} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" placeholder="Luanda, Angola" /></label>
            <button className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">Guardar armazém</button>
          </form>
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Registar movimento</h2>
          <p className="mt-1 text-xs text-slate-500">Registe entradas e saídas para atualizar as existências.</p>
          {products.length === 0 ? <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Cadastre primeiro pelo menos um produto.</p> : <form action={createStockMovement} className="mt-4 grid gap-3">
            <label className="grid gap-1 text-sm font-medium text-slate-700">Produto<select name="product_id" required className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal">{products.map(p => <option key={p.id} value={p.id}>{p.name}{p.sku ? ` · ${p.sku}` : ""}</option>)}</select></label>
            <label className="grid gap-1 text-sm font-medium text-slate-700">Armazém<select name="warehouse_id" className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal"><option value="">Sem armazém específico</option>{warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}</select></label>
            <div className="grid grid-cols-2 gap-3">
              <label className="grid gap-1 text-sm font-medium text-slate-700">Tipo<select name="movement_type" className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal"><option value="in">Entrada</option><option value="out">Saída</option></select></label>
              <label className="grid gap-1 text-sm font-medium text-slate-700">Quantidade<input name="quantity" type="number" min="0.001" step="0.001" required className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" /></label>
            </div>
            <label className="grid gap-1 text-sm font-medium text-slate-700">Referência<input name="reference" maxLength={120} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" placeholder="Guia, fatura ou documento" /></label>
            <label className="grid gap-1 text-sm font-medium text-slate-700">Observações<input name="notes" maxLength={1000} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" /></label>
            <button className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">Guardar movimento</button>
          </form>}
        </section>
      </div>}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold text-slate-900">Existências atuais</h2><span className="text-xs text-slate-500">Resumo por produto e armazém</span></div>
        {balances.length === 0 ? <p className="mt-4 text-sm text-slate-500">Ainda não existem movimentos de stock registados.</p> : <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[500px] text-left text-sm">
          <thead className="border-b text-xs uppercase text-slate-500"><tr><th className="py-3 pr-4">Produto</th><th className="py-3 pr-4">Referência</th><th className="py-3 pr-4">Armazém</th><th className="py-3 text-right">Existência</th></tr></thead>
          <tbody className="divide-y divide-slate-100">{balances.map((b, i) => <tr key={`${b.product_id}-${b.warehouse_name ?? "none"}-${i}`}><td className="py-3 pr-4 font-medium text-slate-900">{b.product_name}</td><td className="py-3 pr-4 text-slate-600">{b.sku || "—"}</td><td className="py-3 pr-4 text-slate-600">{b.warehouse_name || "Sem armazém"}</td><td className="py-3 text-right font-semibold tabular-nums text-slate-900">{Number(b.quantity).toLocaleString("pt-AO")}</td></tr>)}</tbody>
        </table></div>}
      </section>
    </div>
  );
}
