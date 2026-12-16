"use client";

import { useState } from "react";
import { createQuote } from "./actions";

type CustomerOption = { id: string; name: string };
type ProductOption = { id: string; name: string; sku: string | null; sale_price: string | number; currency: string };

export function SalesPanel({ customers, products, canWrite }: {
  customers: CustomerOption[];
  products: ProductOption[];
  canWrite: boolean;
}) {
  const [items, setItems] = useState([{ product_id: products[0]?.id ?? "", quantity: 1 }]);
  const [taxRate, setTaxRate] = useState("0");
  const selectedCurrencies = [...new Set(items.map((item) => products.find((entry) => entry.id === item.product_id)?.currency || "AOA"))];
  const quoteCurrency = selectedCurrencies[0] || "AOA";
  const mixedCurrencies = selectedCurrencies.length > 1;
  const subtotal = items.reduce((sum, item) => {
    const product = products.find((entry) => entry.id === item.product_id);
    return sum + Number(product?.sale_price ?? 0) * item.quantity;
  }, 0);
  const tax = subtotal * Math.min(100, Math.max(0, Number(taxRate) || 0)) / 100;
  const money = (value: number) => new Intl.NumberFormat("pt-AO", { style: "currency", currency: quoteCurrency, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);

  return (
    <div className="mt-8 grid gap-6">
      {!canWrite && <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">O seu perfil não tem permissões para criar cotações.</p>}
      {canWrite && <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Nova cotação</h2>
        {customers.length === 0 || products.length === 0 ? (
          <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Cadastre primeiro pelo menos um cliente e um produto/serviço para criar uma cotação.</p>
        ) : <form action={createQuote} className="mt-4 grid gap-4">
          <label className="grid gap-1 text-sm font-medium text-slate-700">Cliente
            <select name="customer_id" required className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal">
              {customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}</option>)}
            </select>
          </label>
          <div className="grid gap-3">
            <div className="flex items-center justify-between"><h3 className="text-sm font-semibold text-slate-800">Artigos e serviços</h3><button type="button" onClick={() => setItems((current) => [...current, { product_id: products[0].id, quantity: 1 }])} className="text-sm font-semibold text-blue-700">+ Adicionar linha</button></div>
            <input type="hidden" name="items" value={JSON.stringify(items)} />
            {items.map((item, index) => {
              const product = products.find((entry) => entry.id === item.product_id);
              return <div key={index} className="grid gap-2 rounded-xl border border-slate-200 p-3 sm:grid-cols-[1fr_120px_auto] sm:items-end">
                <label className="grid gap-1 text-sm font-medium text-slate-700">Produto / serviço
                  <select value={item.product_id} onChange={(event) => setItems((current) => current.map((line, i) => i === index ? { ...line, product_id: event.target.value } : line))} className="min-w-0 rounded-lg border border-slate-300 px-3 py-2.5 font-normal">
                    {products.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}{entry.sku ? ` · ${entry.sku}` : ""}</option>)}
                  </select>
                  <span className="text-xs text-slate-500">Preço unitário: {product ? new Intl.NumberFormat("pt-AO",{style:"currency",currency:product.currency || "AOA",minimumFractionDigits:2}).format(Number(product.sale_price)) : "—"}</span>
                </label>
                <label className="grid gap-1 text-sm font-medium text-slate-700">Quantidade
                  <input type="number" min="0.001" step="0.001" required value={item.quantity} onChange={(event) => setItems((current) => current.map((line, i) => i === index ? { ...line, quantity: Math.max(0.001, Number(event.target.value) || 0.001) } : line))} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" />
                </label>
                <button type="button" disabled={items.length === 1} onClick={() => setItems((current) => current.filter((_, i) => i !== index))} className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-600 disabled:opacity-40">Remover</button>
              </div>;
            })}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-sm font-medium text-slate-700">Imposto (%)<input name="tax_rate" type="number" min="0" max="100" step="0.01" value={taxRate} onChange={(event) => setTaxRate(event.target.value)} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" /></label>
            <label className="grid gap-1 text-sm font-medium text-slate-700">Válida até<input name="valid_until" type="date" min={new Date().toISOString().slice(0, 10)} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" /></label>
          </div>
          <label className="grid gap-1 text-sm font-medium text-slate-700">Observações<textarea name="notes" maxLength={2000} rows={2} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" /></label>
          {mixedCurrencies && <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Esta cotação mistura moedas diferentes. Separe os artigos AOA e USD/EUR em cotações independentes.</p>}
          <div className="rounded-xl bg-slate-50 p-4 text-sm">
            <div className="flex justify-between"><span>Subtotal</span><strong>{money(subtotal)}</strong></div>
            <div className="mt-2 flex justify-between"><span>Imposto estimado</span><strong>{money(tax)}</strong></div>
            <div className="mt-3 flex justify-between border-t border-slate-200 pt-3 text-base"><span className="font-semibold">Total</span><strong>{money(subtotal + tax)}</strong></div>
          </div>
          <p className="text-xs text-slate-500">Os preços são obtidos do catálogo da empresa no servidor. A cotação será criada como rascunho.</p>
          <button disabled={mixedCurrencies} className="rounded-lg bg-blue-700 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50">Guardar cotação em {quoteCurrency}</button>
        </form>}
      </section>}
    </div>
  );
}
