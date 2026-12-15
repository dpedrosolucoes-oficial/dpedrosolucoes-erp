"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export default function UpdatePasswordForm() {
  const params = useSearchParams();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (password.length < 10 || password !== confirmation) {
      setError("As palavras-passe devem coincidir e ter pelo menos 10 caracteres.");
      return;
    }
    const token = params.get("token");
    if (!token) {
      setError("O link de recuperação está incompleto ou expirou.");
      return;
    }
    setBusy(true);
    const result = await authClient.resetPassword({ newPassword: password, token });
    setBusy(false);
    if (result.error) {
      setError("Não foi possível atualizar. Solicite um novo link de recuperação.");
      return;
    }
    router.push("/login?success=password-updated");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">Definir nova palavra-passe</h1>
        <p className="mt-2 text-sm text-slate-500">Escolha uma palavra-passe com pelo menos 10 caracteres.</p>
        {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block text-sm font-medium text-slate-700">Nova palavra-passe
            <input value={password} onChange={e => setPassword(e.target.value)} type="password" autoComplete="new-password" required minLength={10} maxLength={128} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5" />
          </label>
          <label className="block text-sm font-medium text-slate-700">Confirmar palavra-passe
            <input value={confirmation} onChange={e => setConfirmation(e.target.value)} type="password" autoComplete="new-password" required minLength={10} maxLength={128} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5" />
          </label>
          <button disabled={busy} className="w-full rounded-lg bg-[#10243a] px-4 py-3 font-semibold text-white disabled:opacity-60">{busy ? "A atualizar..." : "Atualizar palavra-passe"}</button>
        </form>
        <Link className="mt-5 inline-block text-sm text-blue-700 hover:underline" href="/login">Voltar ao início de sessão</Link>
      </section>
    </main>
  );
}
