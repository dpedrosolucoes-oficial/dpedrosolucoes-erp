"use client";

import Link from "next/link";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export default function ForgotPasswordPage() {
  const [email,setEmail]=useState(""); const [sent,setSent]=useState(false); const [error,setError]=useState(""); const [busy,setBusy]=useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setBusy(true);
    const result=await authClient.requestPasswordReset({email,redirectTo:"/auth/update-password"});
    setBusy(false);
    if(result.error){setError("Não foi possível enviar o pedido. Verifique a configuração de e-mail.");return;}
    setSent(true);
  }
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <Link href="/login" className="text-sm font-semibold text-blue-700">← Voltar ao início de sessão</Link>
        <h1 className="mt-6 text-2xl font-bold text-slate-900">Recuperar palavra-passe</h1>
        <p className="mt-2 text-sm text-slate-500">Introduza o e-mail associado à conta.</p>
        {sent && <p role="status" className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">Se o endereço estiver registado, receberá instruções. Verifique também a pasta de spam.</p>}
        {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block text-sm font-medium text-slate-700">E-mail
            <input value={email} onChange={e=>setEmail(e.target.value)} type="email" autoComplete="email" required maxLength={254} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5" />
          </label>
          <button disabled={busy} className="w-full rounded-lg bg-[#10243a] px-4 py-3 font-semibold text-white disabled:opacity-60">{busy ? "A enviar..." : "Enviar instruções"}</button>
        </form>
      </section>
    </main>
  );
}
