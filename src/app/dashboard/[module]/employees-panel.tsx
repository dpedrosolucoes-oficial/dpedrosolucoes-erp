type Employee = { id: string; employee_number: string; full_name: string; email: string | null; job_title: string | null; department: string | null; employment_status: string; base_salary: string | number; hire_date: string | Date | null };
export function EmployeesPanel({ employees, canWrite, action, updateAction }: { employees: Employee[]; canWrite: boolean; action: (data: FormData) => void | Promise<void>; updateAction: (data: FormData) => void | Promise<void> }) {
  return <div className="mt-8 space-y-6">
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Registar colaborador</h2>
      {!canWrite ? <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">O seu perfil não pode gerir colaboradores.</p> : <form action={action} className="mt-4 grid gap-3 sm:grid-cols-2">
        <Field name="employee_number" label="Número interno" required /><Field name="full_name" label="Nome completo" required />
        <Field name="email" label="E-mail" type="email" /><Field name="phone" label="Telefone" />
        <Field name="tax_number" label="NIF" /><Field name="job_title" label="Cargo / função" />
        <Field name="department" label="Departamento" /><Field name="hire_date" label="Data de admissão" type="date" />
        <Field name="base_salary" label="Salário base (AOA)" type="number" step="0.01" defaultValue="0" />
        <Field name="notes" label="Observações" />
        <button className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white sm:col-span-2">Guardar colaborador</button>
      </form>}
    </section>
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><h2 className="text-lg font-semibold text-slate-900">Quadro de pessoal</h2>
      {employees.length === 0 ? <p className="mt-4 text-sm text-slate-500">Ainda não existem colaboradores registados.</p> : <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead className="border-b text-xs uppercase text-slate-500"><tr><th className="py-3 pr-3">N.º</th><th className="py-3 pr-3">Colaborador</th><th className="py-3 pr-3">Cargo / departamento</th><th className="py-3 pr-3">Admissão</th><th className="py-3 pr-3">Estado</th><th className="py-3 text-right">Salário base</th><th className="py-3">Atualizar</th></tr></thead><tbody className="divide-y divide-slate-100">{employees.map(e=><tr key={e.id}><td className="py-3 pr-3 font-medium">{e.employee_number}</td><td className="py-3 pr-3">{e.full_name}<span className="block text-xs text-slate-500">{e.email || "Sem e-mail"}</span></td><td className="py-3 pr-3">{e.job_title || "—"}<span className="block text-xs text-slate-500">{e.department || "—"}</span></td><td className="py-3 pr-3">{e.hire_date ? new Date(e.hire_date).toLocaleDateString("pt-AO") : "—"}</td><td className="py-3 pr-3 capitalize">{e.employment_status === "active" ? "Ativo" : e.employment_status === "on_leave" ? "De licença" : "Terminado"}</td><td className="py-3 text-right">{Number(e.base_salary).toLocaleString("pt-AO",{minimumFractionDigits:2})} AOA</td><td className="py-3">{canWrite && <form action={updateAction} className="flex items-center gap-2"><input type="hidden" name="employee_id" value={e.id}/><select name="employment_status" defaultValue={e.employment_status} className="rounded border border-slate-300 px-2 py-1 text-xs"><option value="active">Ativo</option><option value="on_leave">De licença</option><option value="terminated">Terminado</option></select><button className="rounded bg-slate-800 px-2 py-1 text-xs text-white">Guardar</button></form>}</td></tr>)}</tbody></table></div>}
    </section>
    <p className="text-xs text-slate-500">A gestão salarial, processamento de vencimentos, férias e obrigações laborais ainda requerem regras e validação próprias.</p>
  </div>;
}
function Field({name,label,type="text",required=false,defaultValue,step}:{name:string;label:string;type?:string;required?:boolean;defaultValue?:string;step?:string}) { return <label className="grid gap-1 text-sm font-medium text-slate-700">{label}<input name={name} type={type} required={required} defaultValue={defaultValue} step={step} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"/></label>; }
