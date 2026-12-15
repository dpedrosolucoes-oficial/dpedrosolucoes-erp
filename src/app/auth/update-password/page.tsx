import { Suspense } from "react";
import UpdatePasswordForm from "./update-password-form";

export default function UpdatePasswordPage() {
  return (
    <Suspense fallback={<main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10"><p className="text-sm text-slate-600">A carregar formulário...</p></main>}>
      <UpdatePasswordForm />
    </Suspense>
  );
}
