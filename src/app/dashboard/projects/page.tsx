import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

const projectSchema = z.object({
  name: z.string().trim().min(3).max(180),
  project_type: z.enum(["construction", "technology", "security", "energy", "interiors", "other"]),
  client_id: z.string().uuid().optional(),
  location: z.string().trim().max(300),
  objectives: z.string().trim().max(2000),
  responsible_employee_id: z.string().uuid().optional(),
  description: z.string().trim().max(2000),
  priority: z.enum(["low", "normal", "high", "urgent"]),
  start_date: z.string().optional(),
  due_date: z.string().optional(),
  budget: z.coerce.number().min(0).max(999999999999),
});
const taskSchema = z.object({
  project_id: z.string().uuid(),
  title: z.string().trim().min(3).max(180),
  description: z.string().trim().max(1500),
  priority: z.enum(["low", "normal", "high", "urgent"]),
  due_date: z.string().optional(),
});

async function requireProjectsContext() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  const result = await db.query(
    "select company_id, role, is_active from public.profiles where user_id = $1 limit 1",
    [session.user.id],
  );
  const profile = result.rows[0] as { company_id: string | null; role: string; is_active: boolean } | undefined;
  if (!profile?.is_active || !profile.company_id) redirect("/login?error=inactive");
  if (!["owner", "admin", "manager", "sales"].includes(profile.role)) redirect("/dashboard?error=forbidden");
  return { companyId: profile.company_id, userId: session.user.id, role: profile.role };
}

async function createProject(formData: FormData) {
  "use server";
  const parsed = projectSchema.safeParse({
    name: formData.get("name"),
    project_type: formData.get("project_type"),
    client_id: formData.get("client_id") || undefined,
    location: formData.get("location") || "",
    objectives: formData.get("objectives") || "",
    responsible_employee_id: formData.get("responsible_employee_id") || undefined,
    description: formData.get("description") || "",
    priority: formData.get("priority"),
    start_date: formData.get("start_date") || "",
    due_date: formData.get("due_date") || "",
    budget: formData.get("budget") || 0,
  });
  if (!parsed.success) throw new Error("Verifique os dados do projeto.");
  const { companyId, userId } = await requireProjectsContext();
  const year = new Date().getFullYear();
  const code = `PRJ-${year}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
  await db.query(
    `insert into public.projects
      (company_id, code, name, project_type, client_id, location, objectives, responsible_employee_id,
       description, priority, start_date, due_date, budget, approved_budget, created_by)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$13,$14)`,
    [companyId, code, parsed.data.name, parsed.data.project_type, parsed.data.client_id || null,
      parsed.data.location || null, parsed.data.objectives || null, parsed.data.responsible_employee_id || null,
      parsed.data.description || null, parsed.data.priority, parsed.data.start_date || null,
      parsed.data.due_date || null, parsed.data.budget, userId],
  );
  revalidatePath("/dashboard/projects");
  redirect("/dashboard/projects?saved=project");
}

async function createTask(formData: FormData) {
  "use server";
  const parsed = taskSchema.safeParse({
    project_id: formData.get("project_id"),
    title: formData.get("title"),
    description: formData.get("description") || "",
    priority: formData.get("priority"),
    due_date: formData.get("due_date") || "",
  });
  if (!parsed.success) throw new Error("Verifique os dados da tarefa.");
  const { companyId, userId } = await requireProjectsContext();
  const project = await db.query(
    "select id from public.projects where id = $1 and company_id = $2 limit 1",
    [parsed.data.project_id, companyId],
  );
  if (!project.rows[0]) throw new Error("O projeto selecionado não pertence à empresa.");
  await db.query(
    `insert into public.project_tasks
      (company_id, project_id, title, description, priority, due_date, created_by)
     values ($1,$2,$3,$4,$5,$6,$7)`,
    [companyId, parsed.data.project_id, parsed.data.title, parsed.data.description || null,
      parsed.data.priority, parsed.data.due_date || null, userId],
  );
  revalidatePath("/dashboard/projects");
  redirect("/dashboard/projects?saved=task");
}

async function updateTaskStatus(formData: FormData) {
  "use server";
  const id = z.string().uuid().safeParse(formData.get("id"));
  const status = z.enum(["todo", "in_progress", "blocked", "done"]).safeParse(formData.get("status"));
  if (!id.success || !status.success) throw new Error("Estado da tarefa inválido.");
  const { companyId } = await requireProjectsContext();
  await db.query(
    "update public.project_tasks set status = $1, updated_at = now() where id = $2 and company_id = $3",
    [status.data, id.data, companyId],
  );
  revalidatePath("/dashboard/projects");
}

const projectStatus: Record<string, string> = {
  planning: "Planeamento", active: "Em execução", on_hold: "Suspenso",
  completed: "Concluído", cancelled: "Cancelado",
};
const taskStatus: Record<string, string> = {
  todo: "Por iniciar", in_progress: "Em curso", blocked: "Bloqueada", done: "Concluída",
};
const priorityLabel: Record<string, string> = {
  low: "Baixa", normal: "Normal", high: "Alta", urgent: "Urgente",
};
const money = (value: string | number, currency: string) =>
  new Intl.NumberFormat("pt-AO", { style: "currency", currency }).format(Number(value));

export default async function ProjectsPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const query = await searchParams;
  const { companyId } = await requireProjectsContext();
  const [projectsResult, tasksResult, customersResult, employeesResult] = await Promise.all([
    db.query(
      `select p.id, p.code, p.name, p.project_type, p.location, p.description, p.objectives,
              p.status, p.priority, p.start_date, p.due_date, p.budget, p.approved_budget, p.currency,
              c.name as client_name,
              (select e.full_name from public.employees e where e.id = p.responsible_employee_id and e.company_id = p.company_id) as responsible_name,
              count(t.id)::int as task_count,
              count(t.id) filter (where t.status = 'done')::int as completed_tasks,
              coalesce((select sum(ft.amount) from public.finance_transactions ft where ft.company_id = p.company_id and ft.project_id = p.id and ft.transaction_type = 'expense' and ft.status = 'posted'),0) as actual_expenses,
              coalesce((select sum(ft.amount) from public.finance_transactions ft where ft.company_id = p.company_id and ft.project_id = p.id and ft.transaction_type = 'income' and ft.status = 'posted'),0) as actual_revenue
       from public.projects p
       left join public.customers c on c.id = p.client_id and c.company_id = p.company_id
       left join public.project_tasks t on t.project_id = p.id and t.company_id = p.company_id
       where p.company_id = $1
       group by p.id, c.name
       order by case p.status when 'active' then 0 when 'planning' then 1 else 2 end, p.due_date nulls last, p.created_at desc
       limit 100`,
      [companyId],
    ),
    db.query(
      `select t.id, t.project_id, t.title, t.status, t.priority, t.due_date, p.name as project_name
       from public.project_tasks t
       join public.projects p on p.id = t.project_id and p.company_id = t.company_id
       where t.company_id = $1
       order by t.due_date nulls last, t.created_at desc limit 100`,
      [companyId],
    ),
    db.query("select id, name from public.customers where company_id = $1 order by name limit 500", [companyId]),
    db.query("select id, full_name, job_title from public.employees where company_id = $1 and employment_status = 'active' order by full_name limit 500", [companyId]),
  ]);
  const projects = projectsResult.rows as {
    id: string; code: string; name: string; project_type: string; location: string | null;
    description: string | null; objectives: string | null; status: string;
    priority: string; start_date: string | null; due_date: string | null;
    budget: string | number; approved_budget: string | number | null; currency: string;
    client_name: string | null; responsible_name: string | null;
    actual_expenses: string | number; actual_revenue: string | number;
    task_count: number; completed_tasks: number;
  }[];
  const tasks = tasksResult.rows as {
    id: string; project_id: string; title: string; status: string;
    priority: string; due_date: string | null; project_name: string;
  }[];
  const customers = customersResult.rows as { id: string; name: string }[];
  const employees = employeesResult.rows as { id: string; full_name: string; job_title: string | null }[];
  const active = projects.filter((project) => project.status === "active").length;
  const openTasks = tasks.filter((task) => task.status !== "done").length;
  const totalRevenue = projects.reduce((sum, project) => sum + Number(project.actual_revenue), 0);
  const totalCosts = projects.reduce((sum, project) => sum + Number(project.actual_expenses), 0);
  const projectTypeLabel: Record<string, string> = {
    construction: "Construção", technology: "Tecnologia", security: "Segurança eletrónica",
    energy: "Energia", interiors: "Decoração de interiores", other: "Outro",
  };

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5">
          <div><p className="text-xs font-bold uppercase tracking-[.2em] text-orange-600">D.PEDRO SOLUÇÕES · ERP</p><h1 className="mt-1 text-2xl font-bold">Projetos e tarefas</h1></div>
          <Link href="/dashboard" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-50">← Painel ERP</Link>
        </div>
      </header>
      <div className="mx-auto max-w-7xl space-y-7 px-5 py-8">
        {query.saved && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{query.saved === "project" ? "Projeto registado com sucesso." : "Tarefa registada com sucesso."}</p>}
        <section className="grid gap-4 sm:grid-cols-3">
          <article className="rounded-xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Total de projetos</p><strong className="mt-2 block text-3xl">{projects.length}</strong></article>
          <article className="rounded-xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Projetos em execução</p><strong className="mt-2 block text-3xl">{active}</strong></article>
          <article className="rounded-xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Tarefas por concluir</p><strong className="mt-2 block text-3xl">{openTasks}</strong></article>
          <article className="rounded-xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Receitas registadas</p><strong className="mt-2 block text-xl">{money(totalRevenue, "AOA")}</strong></article>
          <article className="rounded-xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Despesas registadas</p><strong className="mt-2 block text-xl">{money(totalCosts, "AOA")}</strong></article>
        </section>
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-bold">Registar projeto</h2>
            <p className="mt-1 text-sm text-slate-500">Acompanhe instalações, segurança eletrónica, energia e outros serviços.</p>
            <form action={createProject} className="mt-5 grid gap-3">
              <label className="grid gap-1 text-sm font-medium">Nome do projeto *<input name="name" required minLength={3} maxLength={180} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" placeholder="Instalação de videovigilância" /></label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1 text-sm font-medium">Área do projeto<select name="project_type" className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal"><option value="construction">Construção</option><option value="technology">Tecnologia</option><option value="security">Segurança eletrónica</option><option value="energy">Energia</option><option value="interiors">Decoração de interiores</option><option value="other">Outro</option></select></label>
                <label className="grid gap-1 text-sm font-medium">Cliente<select name="client_id" className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal"><option value="">Sem cliente associado</option>{customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}</option>)}</select></label>
                <label className="grid gap-1 text-sm font-medium">Localização<input name="location" maxLength={300} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" placeholder="Luanda, município..." /></label>
                <label className="grid gap-1 text-sm font-medium">Responsável<select name="responsible_employee_id" className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal"><option value="">A definir</option>{employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.full_name}{employee.job_title ? ` · ${employee.job_title}` : ""}</option>)}</select></label>
              </div>
              <label className="grid gap-1 text-sm font-medium">Objetivos<textarea name="objectives" rows={2} maxLength={2000} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" placeholder="Resultados e entregáveis esperados." /></label>
              <label className="grid gap-1 text-sm font-medium">Descrição<textarea name="description" rows={2} maxLength={2000} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" placeholder="Âmbito técnico e observações." /></label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1 text-sm font-medium">Prioridade<select name="priority" className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal"><option value="normal">Normal</option><option value="low">Baixa</option><option value="high">Alta</option><option value="urgent">Urgente</option></select></label>
                <label className="grid gap-1 text-sm font-medium">Orçamento (AOA)<input name="budget" type="number" min="0" step="0.01" defaultValue="0" className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" /></label>
                <label className="grid gap-1 text-sm font-medium">Data de início<input name="start_date" type="date" className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" /></label>
                <label className="grid gap-1 text-sm font-medium">Prazo previsto<input name="due_date" type="date" className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" /></label>
              </div>
              <button className="rounded-lg bg-orange-600 px-5 py-3 text-sm font-bold text-white hover:bg-orange-700">Guardar projeto</button>
            </form>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-bold">Adicionar tarefa</h2>
            <p className="mt-1 text-sm text-slate-500">Divida cada projeto em atividades acompanháveis.</p>
            <form action={createTask} className="mt-5 grid gap-3">
              <label className="grid gap-1 text-sm font-medium">Projeto *<select name="project_id" required disabled={projects.length === 0} className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal"><option value="">Selecione um projeto</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.code} · {project.name}</option>)}</select></label>
              <label className="grid gap-1 text-sm font-medium">Tarefa *<input name="title" required minLength={3} maxLength={180} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" placeholder="Instalar câmaras e configurar gravação" /></label>
              <label className="grid gap-1 text-sm font-medium">Descrição<textarea name="description" rows={2} maxLength={1500} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" /></label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1 text-sm font-medium">Prioridade<select name="priority" className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal"><option value="normal">Normal</option><option value="low">Baixa</option><option value="high">Alta</option><option value="urgent">Urgente</option></select></label>
                <label className="grid gap-1 text-sm font-medium">Prazo<input name="due_date" type="date" className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" /></label>
              </div>
              <button disabled={projects.length === 0} className="rounded-lg bg-[#12243a] px-5 py-3 text-sm font-bold text-white disabled:opacity-40">Guardar tarefa</button>
            </form>
          </div>
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold">Carteira de projetos</h2>
          {projects.length === 0 ? <p className="mt-4 rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">Ainda não existem projetos. Registe o primeiro projeto acima.</p> : <div className="mt-4 grid gap-4 md:grid-cols-2">{projects.map((project) => <article key={project.id} className="rounded-xl border border-slate-200 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs font-bold text-orange-600">{project.code}</span><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold">{projectStatus[project.status] ?? project.status}</span></div>
            <h3 className="mt-2 text-lg font-bold">{project.name}</h3>
            <div className="mt-2 flex flex-wrap gap-2 text-xs"><span className="rounded-full bg-orange-50 px-2.5 py-1 font-semibold text-orange-700">{projectTypeLabel[project.project_type] ?? project.project_type}</span>{project.client_name && <span className="rounded-full bg-slate-100 px-2.5 py-1">{project.client_name}</span>}</div>
            {project.description && <p className="mt-2 text-sm leading-6 text-slate-500">{project.description}</p>}
            {project.objectives && <p className="mt-2 text-sm"><strong>Objetivos:</strong> {project.objectives}</p>}
            <div className="mt-4 flex flex-wrap gap-3 text-xs text-slate-500"><span>Local: {project.location || "Por definir"}</span><span>Responsável: {project.responsible_name || "Por atribuir"}</span><span>Prioridade: {priorityLabel[project.priority]}</span><span>Prazo: {project.due_date ? new Date(project.due_date).toLocaleDateString("pt-AO") : "Não definido"}</span><span>{project.task_count} tarefas · {project.completed_tasks} concluídas</span></div>
            <div className="mt-3 grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3 text-sm"><div><span className="text-xs text-slate-500">Orçamento aprovado</span><p className="font-bold">{money(project.approved_budget ?? project.budget, project.currency)}</p></div><div><span className="text-xs text-slate-500">Despesas realizadas</span><p className="font-bold">{money(project.actual_expenses, project.currency)}</p></div><div><span className="text-xs text-slate-500">Receitas registadas</span><p className="font-bold">{money(project.actual_revenue, project.currency)}</p></div><div><span className="text-xs text-slate-500">Resultado registado</span><p className="font-bold">{money(Number(project.actual_revenue) - Number(project.actual_expenses), project.currency)}</p></div></div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${project.task_count ? Math.round(project.completed_tasks / project.task_count * 100) : 0}%` }} /></div>
          </article>)}</div>}
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold">Tarefas recentes</h2>
          {tasks.length === 0 ? <p className="mt-4 text-sm text-slate-500">As tarefas dos projetos serão apresentadas aqui.</p> : <div className="mt-4 divide-y divide-slate-100">{tasks.map((task) => <article key={task.id} className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center">
            <div><h3 className="font-semibold">{task.title}</h3><p className="mt-1 text-xs text-slate-500">{task.project_name} · {priorityLabel[task.priority]} · {task.due_date ? new Date(task.due_date).toLocaleDateString("pt-AO") : "Sem prazo"}</p></div>
            <form action={updateTaskStatus} className="flex gap-2"><input type="hidden" name="id" value={task.id}/><select name="status" defaultValue={task.status} aria-label={`Estado da tarefa ${task.title}`} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">{Object.entries(taskStatus).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><button className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold hover:bg-slate-50">Atualizar</button></form>
          </article>)}</div>}
        </section>
        <p className="text-xs leading-5 text-slate-500">Os registos são isolados por empresa. A atribuição de tarefas a colaboradores e notificações automáticas serão acrescentadas numa próxima fase.</p>
      </div>
    </main>
  );
}
