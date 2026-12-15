import Link from "next/link";
import { requestPasswordReset } from "@/app/auth/actions";

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ error?: string; success?: string }> }) {
  const params = await searchParams;
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <Link href="/login" className="text-sm font-semibold text-blue-700">← Voltar ao início de sessão</Link>
        <h1 className="mt-6 text-2xl font-bold text-slate-900">Recuperar palavra-passe</h1>
        <p className="mt-2 text-sm text-slate-500">Introduza o e-mail associado à conta. Se existir uma conta, receberá instruções para redefinir a palavra-passe.</p>
        {params.error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">Introduza um endereço de e-mail válido.</p>}
        {params.success && <p role="status" className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">Se o endereço estiver registado, enviaremos as instruções de recuperação.</p>}
        <form action={requestPasswordReset} className="mt-6 space-y-4">
          <label className="block text-sm font-medium text-slate-700">E-mail
            <input name="email" type="email" autoComplete="email" required maxLength={254} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5" />
          </label>
          <button className="w-full rounded-lg bg-[#10243a] px-4 py-3 font-semibold text-white">Enviar instruções</button>
        </form>
      </section>
    </main>
  );
}
