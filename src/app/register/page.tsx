import Link from "next/link";
import { signUp } from "@/app/auth/actions";

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ error?: string; success?: string }> }) {
  const params = await searchParams;
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <Link href="/" className="text-sm font-semibold text-blue-700">D.PEDRO SOLUÇÕES · ERP</Link>
        <h1 className="mt-6 text-2xl font-bold text-slate-900">Criar conta</h1>
        <p className="mt-2 text-sm text-slate-500">O registo cria uma conta padrão. O acesso à empresa e os privilégios administrativos serão atribuídos separadamente.</p>
        {params.error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">Dados inválidos ou não foi possível criar a conta. Verifique os campos.</p>}
        {params.success === "check-email" && <p role="status" className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">Conta submetida. Consulte o seu e-mail para confirmar o endereço antes de entrar.</p>}
        <form action={signUp} className="mt-6 space-y-4">
          <label className="block text-sm font-medium text-slate-700">Nome completo
            <input name="fullName" autoComplete="name" required minLength={2} maxLength={120} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5" />
          </label>
          <label className="block text-sm font-medium text-slate-700">E-mail
            <input name="email" type="email" autoComplete="email" required maxLength={254} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5" />
          </label>
          <label className="block text-sm font-medium text-slate-700">Palavra-passe (mínimo 10 caracteres)
            <input name="password" type="password" autoComplete="new-password" required minLength={10} maxLength={128} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5" />
          </label>
          <button className="w-full rounded-lg bg-[#10243a] px-4 py-3 font-semibold text-white">Registar</button>
        </form>
        <p className="mt-5 text-sm text-slate-600">Já tem conta? <Link className="text-blue-700 hover:underline" href="/login">Iniciar sessão</Link></p>
      </section>
    </main>
  );
}
