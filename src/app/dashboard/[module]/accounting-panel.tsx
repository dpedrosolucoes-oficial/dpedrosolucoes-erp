type Entry = {id:string;entry_number:string;entry_date:string|Date;description:string;debit_account:string;credit_account:string;amount:string|number;status:string};
export function AccountingPanel({entries,canWrite,action}:{entries:Entry[];canWrite:boolean;action:(data:FormData)=>void|Promise<void>}) {
  const total=entries.filter(e=>e.status==="posted").reduce((sum,e)=>sum+Number(e.amount),0);
  return <div className="mt-8 space-y-6">
    <section className="grid gap-4 sm:grid-cols-3">
      <Metric label="Lançamentos recentes" value={String(entries.length)}/><Metric label="Movimentos contabilizados" value={String(entries.filter(e=>e.status==="posted").length)}/><Metric label="Valor dos lançamentos listados" value={total.toLocaleString("pt-AO",{minimumFractionDigits:2})+" AOA"}/>
    </section>
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><h2 className="text-lg font-semibold text-slate-900">Novo lançamento de dupla entrada</h2>
      <p className="mt-2 text-sm text-slate-600">Cada lançamento regista o mesmo valor a débito e a crédito, mantendo o equilíbrio do movimento.</p>
      {!canWrite?<p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">O seu perfil não pode lançar movimentos contabilísticos.</p>:<form action={action} className="mt-4 grid gap-3 sm:grid-cols-2">
        <Field name="entry_date" label="Data" type="date" defaultValue={new Date().toISOString().slice(0,10)} required/><Field name="amount" label="Valor (AOA)" type="number" step="0.01" required/>
        <Field name="debit_account" label="Conta a débito" placeholder="Ex.: 11 - Caixa" required/><Field name="credit_account" label="Conta a crédito" placeholder="Ex.: 71 - Vendas" required/>
        <div className="sm:col-span-2"><Field name="description" label="Descrição / histórico" required/></div>
        <button className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white sm:col-span-2">Registar lançamento</button>
      </form>}
    </section>
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><h2 className="text-lg font-semibold text-slate-900">Diário contabilístico</h2>
      {entries.length===0?<p className="mt-4 text-sm text-slate-500">Ainda não existem lançamentos.</p>:<div className="mt-4 overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead className="border-b text-xs uppercase text-slate-500"><tr><th className="py-3 pr-3">N.º / Data</th><th className="py-3 pr-3">Descrição</th><th className="py-3 pr-3">Débito</th><th className="py-3 pr-3">Crédito</th><th className="py-3 pr-3">Estado</th><th className="py-3 text-right">Valor</th></tr></thead><tbody className="divide-y divide-slate-100">{entries.map(e=><tr key={e.id}><td className="py-3 pr-3 font-medium">{e.entry_number}<span className="block text-xs text-slate-500">{new Date(e.entry_date).toLocaleDateString("pt-AO")}</span></td><td className="py-3 pr-3">{e.description}</td><td className="py-3 pr-3">{e.debit_account}</td><td className="py-3 pr-3">{e.credit_account}</td><td className="py-3 pr-3">{e.status==="posted"?"Lançado":e.status==="draft"?"Rascunho":"Anulado"}</td><td className="py-3 text-right font-semibold">{Number(e.amount).toLocaleString("pt-AO",{minimumFractionDigits:2})} AOA</td></tr>)}</tbody></table></div>}
    </section>
    <p className="text-xs text-slate-500">Plano de contas, períodos, balancetes, demonstrações financeiras, reconciliação bancária e conformidade fiscal ainda necessitam de configuração contabilística validada.</p>
  </div>;
}
function Metric({label,value}:{label:string;value:string}){return <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-xl font-bold text-slate-900">{value}</p></article>;}
function Field({name,label,type="text",required=false,defaultValue,step,placeholder}:{name:string;label:string;type?:string;required?:boolean;defaultValue?:string;step?:string;placeholder?:string}){return <label className="grid gap-1 text-sm font-medium text-slate-700">{label}<input name={name} type={type} required={required} defaultValue={defaultValue} step={step} placeholder={placeholder} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"/></label>;}
