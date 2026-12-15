import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

type ContactRow = { id: string; name: string; email: string | null; phone: string | null; tax_number: string | null; address: string | null; notes: string | null; kind: "Cliente" | "Fornecedor"; created_at: Date };

const CONTACT_WRITE_ROLES = new Set(["owner", "admin", "manager", "sales"]);

async function requireContactContext() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  const result = await db.query(
    "select company_id, is_active, role from public.profiles where user_id = $1 limit 1",
    [session.user.id],
  );
  const profile = result.rows[0] as { company_id: string | null; is_active: boolean; role: string } | undefined;
  if (!profile || profile.is_active !== true || !profile.company_id) {
    throw new Error("Conta sem associação empresarial ativa. Contacte o administrador do ERP.");
  }
  return { companyId: profile.company_id, role: profile.role };
}

async function createContact(formData: FormData) {
  "use server";
  const { companyId, role } = await requireContactContext();
  if (!CONTACT_WRITE_ROLES.has(role)) {
    throw new Error("O seu perfil não tem permissão para criar contactos.");
  }

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim() || null;
  const phone = String(formData.get("phone") ?? "").trim() || null;
  const taxNumber = String(formData.get("tax_number") ?? "").trim() || null;
  const address = String(formData.get("address") ?? "").trim() || null;
  const notes = String(formData.get("notes") ?? "").trim() || null;
  const kind = String(formData.get("kind") ?? "");

  if (name.length < 2 || name.length > 180) throw new Error("Indique um nome válido (2 a 180 caracteres).");
  if (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    throw new Error("Indique um endereço de e-mail válido.");
  }
  if (phone && phone.length > 40) throw new Error("O telefone excede o limite permitido.");
  if (taxNumber && taxNumber.length > 40) throw new Error("O NIF excede o limite permitido.");
  if (address && address.length > 500) throw new Error("O endereço excede o limite permitido.");
  if (notes && notes.length > 3000) throw new Error("As observações excedem o limite permitido.");

  if (kind === "Cliente") {
    await db.query(
      "insert into public.customers (company_id, name, email, phone, tax_number, address, notes) values ($1,$2,$3,$4,$5,$6,$7)",
      [companyId, name, email, phone, taxNumber, address, notes],
    );
  } else if (kind === "Fornecedor") {
    await db.query(
      "insert into public.suppliers (company_id, name, email, phone, tax_number, address, notes) values ($1,$2,$3,$4,$5,$6,$7)",
      [companyId, name, email, phone, taxNumber, address, notes],
    );
  } else {
    throw new Error("Categoria de contacto inválida.");
  }
  revalidatePath("/dashboard/contacts");
}

export default async function ContactsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  const profileResult = await db.query(
    "select company_id, is_active from public.profiles where user_id = $1 limit 1",
    [session.user.id],
  );
  const profile = profileResult.rows[0] as { company_id: string | null; is_active: boolean } | undefined;
  if (profile?.is_active === false) redirect("/login?error=inactive");
  const companyId = profile?.is_active === true ? profile.company_id : null;

  let contacts: ContactRow[] = [];
  if (companyId) {
    const result = await db.query(
      "select id, name, email, phone, tax_number, address, notes, 'Cliente'::text as kind, created_at from public.customers where company_id = $1 union all select id, name, email, phone, tax_number, address, notes, 'Fornecedor'::text as kind, created_at from public.suppliers where company_id = $1 order by created_at desc",
      [companyId],
    );
    contacts = result.rows as ContactRow[];
  }
  const customers = contacts.filter((contact) => contact.kind === "Cliente").length;
  const suppliers = contacts.length - customers;

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5">
          <div><p className="text-xs font-bold uppercase tracking-[.2em] text-orange-600">D.PEDRO SOLUÇÕES · ERP</p><h1 className="mt-1 text-2xl font-bold text-slate-900">Contactos de clientes e empresas</h1></div>
          <Link href="/dashboard" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-50">← Painel ERP</Link>
        </div>
      </header>
      <div className="mx-auto max-w-7xl space-y-7 px-5 py-8">
        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Todos os contactos</p><p className="mt-2 text-3xl font-bold">{contacts.length}</p></div>
          <div className="rounded-xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Clientes</p><p className="mt-2 text-3xl font-bold">{customers}</p></div>
          <div className="rounded-xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Fornecedores / empresas</p><p className="mt-2 text-3xl font-bold">{suppliers}</p></div>
        </section>
        {!companyId && <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">A sua conta ainda não está associada a uma empresa ativa. A associação é necessária antes de consultar ou registar contactos.</div>}
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold">Registar novo contacto</h2>
          <p className="mt-1 text-sm text-slate-500">Registe clientes individuais ou empresariais e fornecedores. Os dados ficam separados por empresa.</p>
          <form action={createContact} className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-sm font-medium">Categoria<select name="kind" className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-3"><option>Cliente</option><option>Fornecedor</option></select></label>
            <label className="text-sm font-medium">Nome / Razão social *<input name="name" required minLength={2} maxLength={180} className="mt-1 w-full rounded-lg border border-slate-300 p-3" placeholder="Nome da pessoa ou empresa"/></label>
            <label className="text-sm font-medium">NIF<input name="tax_number" maxLength={40} className="mt-1 w-full rounded-lg border border-slate-300 p-3" placeholder="Número de identificação fiscal"/></label>
            <label className="text-sm font-medium">E-mail<input name="email" type="email" maxLength={254} className="mt-1 w-full rounded-lg border border-slate-300 p-3" placeholder="email@empresa.ao"/></label>
            <label className="text-sm font-medium">Telefone / WhatsApp<input name="phone" type="tel" maxLength={40} className="mt-1 w-full rounded-lg border border-slate-300 p-3" placeholder="+244 ..."/></label>
            <label className="text-sm font-medium">Endereço<input name="address" maxLength={500} className="mt-1 w-full rounded-lg border border-slate-300 p-3" placeholder="Rua, município, província"/></label>
            <label className="text-sm font-medium sm:col-span-2 lg:col-span-3">Observações<textarea name="notes" maxLength={3000} rows={2} className="mt-1 w-full rounded-lg border border-slate-300 p-3" placeholder="Pessoa de contacto, cargo ou notas comerciais"/></label>
            <div className="sm:col-span-2 lg:col-span-3"><button disabled={!companyId || profile?.is_active !== true} className="rounded-lg bg-orange-600 px-5 py-3 text-sm font-bold text-white hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-50">Guardar contacto</button></div>
          </form>
        </section>
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-6 py-5"><h2 className="text-lg font-bold">Lista de contactos</h2><p className="mt-1 text-sm text-slate-500">Registos da empresa autenticada.</p></div>
          {contacts.length ? <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-6 py-3">Nome / Empresa</th><th className="px-6 py-3">Categoria</th><th className="px-6 py-3">Telefone</th><th className="px-6 py-3">E-mail</th><th className="px-6 py-3">NIF</th><th className="px-6 py-3">Endereço</th></tr></thead><tbody className="divide-y divide-slate-100">{contacts.map((contact) => <tr key={contact.id}><td className="px-6 py-4 font-semibold">{contact.name}</td><td className="px-6 py-4"><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold">{contact.kind}</span></td><td className="px-6 py-4">{contact.phone || "—"}</td><td className="px-6 py-4">{contact.email || "—"}</td><td className="px-6 py-4">{contact.tax_number || "—"}</td><td className="px-6 py-4">{contact.address || "—"}</td></tr>)}</tbody></table></div> : <div className="px-6 py-12 text-center"><p className="font-semibold text-slate-700">Ainda não existem contactos registados.</p><p className="mt-1 text-sm text-slate-500">Utilize o formulário acima para adicionar o primeiro cliente ou fornecedor, após a associação da conta à empresa.</p></div>}
        </section>
      </div>
    </main>
  );
}
