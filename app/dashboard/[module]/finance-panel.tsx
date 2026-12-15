type Transaction = { id: string; transaction_type: string; category: string; description: string; amount: string | number; currency: string; payment_method: string | null; transaction_date: string | Date; status: string };

export function FinancePanel({ transactions, summary, canWrite, action }: {
  transactions: Transaction[];
  summary: { income: number; expense: number };
  canWrite: boolean;
  action: (formData: FormData) => void | Promise<void>;
}) {
  const money = (value: number) => value.toLocaleString("pt-AO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return <div className="mt-8 grid gap-6">
    <div className="grid gap-3 sm:grid-cols-3">
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5"><p className="text-sm text-emerald-800">Receitas registadas</p><p className="mt-2 text-2xl font-bold text-emerald-950">{money(summary.income)} AOA</p></div>
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5"><p className="text-sm text-rose-800">Despesas registadas</p><p className="mt-2 text-2xl font-bold text-rose-950">{money(summary.expense)} AOA</p></div>
      <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-600">Saldo operacional</p><p className="mt-2 text-2xl font-bold text-slate-900">{money(summary.income - summary.expense)} AOA</p></div>
    </div>
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Novo movimento financeiro</h2>
      {!canWrite && <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">O seu perfil não tem permissão para registar movimentos financeiros.</p>}
      {canWrite && <form action={action} className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-medium text-slate-700">Tipo<select name="transaction_type" required className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal"><option value="income">Receita</option><option value="expense">Despesa</option></select></label>
        <label className="grid gap-1 text-sm font-medium text-slate-700">Categoria<input name="category" required minLength={2} maxLength={100} placeholder="Ex.: Vendas, renda, transporte" className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" /></label>
        <label className="grid gap-1 text-sm font-medium text-slate-700">Descrição<input name="description" required minLength={2} maxLength={500} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" /></label>
        <label className="grid gap-1 text-sm font-medium text-slate-700">Valor (AOA)<input name="amount" type="number" min="0.01" step="0.01" required className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" /></label>
        <label className="grid gap-1 text-sm font-medium text-slate-700">Data<input name="transaction_date" type="date" required defaultValue={new Date().toISOString().slice(0,10)} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" /></label>
        <label className="grid gap-1 text-sm font-medium text-slate-700">Meio de pagamento<input name="payment_method" maxLength={80} placeholder="Transferência, numerário..." className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" /></label>
        <label className="grid gap-1 text-sm font-medium text-slate-700 sm:col-span-2">Referência<input name="reference" maxLength={120} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" /></label>
        <button className="rounded-lg bg-blue-700 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-800 sm:col-span-2">Guardar movimento</button>
      </form>}
    </section>
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Movimentos recentes</h2>
      {transactions.length === 0 ? <p className="mt-4 text-sm text-slate-500">Ainda não existem movimentos financeiros.</p> : <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead className="border-b text-xs uppercase text-slate-500"><tr><th className="py-3 pr-4">Data</th><th className="py-3 pr-4">Tipo</th><th className="py-3 pr-4">Categoria / descrição</th><th className="py-3 pr-4">Meio</th><th className="py-3 text-right">Valor</th></tr></thead><tbody className="divide-y divide-slate-100">{transactions.map((t) => <tr key={t.id}><td className="py-3 pr-4">{new Date(t.transaction_date).toLocaleDateString("pt-AO")}</td><td className="py-3 pr-4">{t.transaction_type === "income" ? "Receita" : "Despesa"}</td><td className="py-3 pr-4"><strong>{t.category}</strong><span className="block text-xs text-slate-500">{t.description}</span></td><td className="py-3 pr-4">{t.payment_method || "—"}</td><td className="py-3 text-right font-semibold">{t.transaction_type === "income" ? "+" : "−"}{money(Number(t.amount))} {t.currency}</td></tr>)}</tbody></table></div>}
    </section>
  </div>;
}
