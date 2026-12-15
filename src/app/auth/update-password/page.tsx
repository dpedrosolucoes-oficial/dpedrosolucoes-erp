import Link from "next/link";
import { updatePassword } from "@/app/auth/actions";

export default async function UpdatePasswordPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const params = await searchParams;
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">Definir nova palavra-passe</h1>
        <p className="mt-2 text-sm text-slate-500">Escolha uma palavra-passe com pelo menos 10 caracteres.</p>
        {params.error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">Não foi possível atualizar. Confirme se abriu o link recebido por e-mail e se as palavras-passe coincidem.</p>}
        <form action={updatePassword} className="mt-6 space-y-4">
          <label className="block text-sm font-medium text-slate-700">Nova palavra-passe
            <input name="password" type="password" autoComplete="new-password" required minLength={10} maxLength={128} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5" />
          </label>
          <label className="block text-sm font-medium text-slate-700">Confirmar palavra-passe
            <input name="confirmation" type="password" autoComplete="new-password" required minLength={10} maxLength={128} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5" />
          </label>
          <button className="w-full rounded-lg bg-[#10243a] px-4 py-3 font-semibold text-white">Atualizar palavra-passe</button>
        </form>
        <Link className="mt-5 inline-block text-sm text-blue-700 hover:underline" href="/login">Voltar ao início de sessão</Link>
      </section>
    </main>
  );
}
