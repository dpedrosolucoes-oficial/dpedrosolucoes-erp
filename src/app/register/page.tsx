"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export default function RegisterPage() {
  const router = useRouter();
  const [name,setName]=useState(""); const [email,setEmail]=useState(""); const [password,setPassword]=useState("");
  const [error,setError]=useState(""); const [busy,setBusy]=useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setBusy(true);
    const result = await authClient.signUp.email({ name, email, password, callbackURL: "/dashboard" });
    setBusy(false);
    if(result.error){setError("Não foi possível criar a conta. Confirme os dados e tente novamente.");return;}
    router.push("/dashboard"); router.refresh();
  }
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <Link href="/" className="text-sm font-semibold text-blue-700">D.PEDRO SOLUÇÕES · ERP</Link>
        <h1 className="mt-6 text-2xl font-bold text-slate-900">Criar conta</h1>
        <p className="mt-2 text-sm text-slate-500">A conta criada não recebe automaticamente acesso a uma empresa nem privilégios administrativos.</p>
        {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block text-sm font-medium text-slate-700">Nome completo
            <input value={name} onChange={e=>setName(e.target.value)} autoComplete="name" required minLength={2} maxLength={120} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5" />
          </label>
          <label className="block text-sm font-medium text-slate-700">E-mail
            <input value={email} onChange={e=>setEmail(e.target.value)} type="email" autoComplete="email" required maxLength={254} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5" />
          </label>
          <label className="block text-sm font-medium text-slate-700">Palavra-passe (mínimo 10 caracteres)
            <input value={password} onChange={e=>setPassword(e.target.value)} type="password" autoComplete="new-password" required minLength={10} maxLength={128} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5" />
          </label>
          <button disabled={busy} className="w-full rounded-lg bg-[#10243a] px-4 py-3 font-semibold text-white disabled:opacity-60">{busy ? "A criar..." : "Registar"}</button>
        </form>
        <p className="mt-5 text-sm text-slate-600">Já tem conta? <Link className="text-blue-700 hover:underline" href="/login">Iniciar sessão</Link></p>
      </section>
    </main>
  );
}
