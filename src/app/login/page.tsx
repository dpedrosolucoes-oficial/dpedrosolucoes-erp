import Link from "next/link";
import { signIn } from "@/app/auth/actions";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; success?: string }> }) {
  const params = await searchParams;
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <Link href="/" className="text-sm font-semibold text-blue-700">D.PEDRO SOLUÇÕES · ERP</Link>
        <h1 className="mt-6 text-2xl font-bold text-slate-900">Iniciar sessão</h1>
        <p className="mt-2 text-sm text-slate-500">Aceda à sua área de gestão empresarial.</p>
        {params.error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">Não foi possível iniciar sessão. Verifique os seus dados e tente novamente.</p>}
        {params.success && <p role="status" className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">Palavra-passe atualizada. Já pode iniciar sessão.</p>}
        <form action={signIn} className="mt-6 space-y-4">
          <label className="block text-sm font-medium text-slate-700">E-mail
            <input name="email" type="email" autoComplete="email" required maxLength={254} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5" />
          </label>
          <label className="block text-sm font-medium text-slate-700">Palavra-passe
            <input name="password" type="password" autoComplete="current-password" required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5" />
          </label>
          <button className="w-full rounded-lg bg-[#10243a] px-4 py-3 font-semibold text-white">Entrar</button>
        </form>
        <div className="mt-5 flex justify-between gap-3 text-sm">
          <Link className="text-blue-700 hover:underline" href="/forgot-password">Esqueci a palavra-passe</Link>
          <Link className="text-blue-700 hover:underline" href="/register">Criar conta</Link>
        </div>
      </section>
    </main>
  );
}
