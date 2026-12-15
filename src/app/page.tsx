import { getTranslations } from "@/lib/i18n";
import { ArrowUpRight, Boxes, ChartNoAxesCombined, ClipboardList, CreditCard, FileText, Package, ShoppingCart, Users, Truck } from "lucide-react";

const modules = [
  { key: "sales", icon: ShoppingCart, count: "—" },
  { key: "purchases", icon: ClipboardList, count: "—" },
  { key: "inventory", icon: Boxes, count: "—" },
  { key: "customers", icon: Users, count: "—" },
  { key: "suppliers", icon: Truck, count: "—" },
  { key: "finance", icon: CreditCard, count: "—" },
  { key: "reports", icon: ChartNoAxesCombined, count: "—" },
] as const;

export default function Home() {
  const t = getTranslations("pt");
  return (
    <main className="min-h-screen md:flex">
      <aside className="w-full bg-[#10243a] p-6 text-white md:min-h-screen md:w-64">
        <div className="mb-10">
          <div className="text-lg font-bold tracking-wide">{t.brand}</div>
          <div className="mt-1 text-xs text-slate-300">{t.subtitle}</div>
        </div>
        <nav className="space-y-2">
          <div className="rounded-xl bg-white/15 px-4 py-3 text-sm font-semibold">{t.overview}</div>
          {modules.map(({ key, icon: Icon }) => (
            <div key={key} className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-300">
              <Icon size={17} /> {t[key]}
            </div>
          ))}
        </nav>
        <div className="mt-10 rounded-xl border border-white/15 p-3 text-xs text-slate-300">
          ERP • Angola<br />Português · English · Français
        </div>
      </aside>

      <section className="min-w-0 flex-1 p-5 md:p-10">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-slate-500">{t.status}</p>
            <h1 className="mt-1 text-2xl font-bold text-[#10243a]">{t.welcome}</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-500">{t.description}</p>
          </div>
          <div className="rounded-full border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800">{t.pending}</div>
        </header>

        <div className="mb-6 rounded-2xl border border-blue-100 bg-blue-50 p-5">
          <div className="flex items-start gap-3">
            <FileText className="mt-1 text-blue-700" size={20} />
            <div>
              <h2 className="font-semibold text-blue-950">Próxima etapa: configuração segura</h2>
              <p className="mt-1 text-sm leading-6 text-blue-900">{t.setup}</p>
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {modules.map(({ key, icon: Icon, count }) => (
            <article key={key} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="rounded-xl bg-slate-100 p-3 text-[#1769aa]"><Icon size={21} /></span>
                <ArrowUpRight size={17} className="text-slate-400" />
              </div>
              <h2 className="mt-5 font-semibold text-[#10243a]">{t[key]}</h2>
              <p className="mt-1 text-sm text-slate-500">Módulo preparado para implementação</p>
              <div className="mt-4 text-2xl font-bold text-slate-300">{count}</div>
            </article>
          ))}
        </div>
        <footer className="mt-10 flex items-center gap-2 text-xs text-slate-400">
          <Package size={14} /> D.PEDRO SOLUÇÕES, Lda. · Plataforma ERP em desenvolvimento
        </footer>
      </section>
    </main>
  );
}
