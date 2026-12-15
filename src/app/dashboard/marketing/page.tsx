import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

const allowedRoles = ["owner", "admin", "manager", "sales"];

async function requireMarketingContext() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  const result = await db.query(
    "select company_id, role, is_active from public.profiles where user_id = $1 limit 1",
    [session.user.id],
  );
  const profile = result.rows[0] as { company_id: string | null; role: string; is_active: boolean } | undefined;
  if (!profile?.is_active || !profile.company_id) redirect("/login?error=inactive");
  if (!allowedRoles.includes(profile.role)) redirect("/dashboard?error=forbidden");
  return { companyId: profile.company_id, userId: session.user.id };
}

const mediaSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().max(1500),
  provider: z.enum(["youtube", "vimeo", "mp4"]),
  media_url: z.string().url().max(2048),
  poster_url: z.union([z.literal(""), z.string().url().max(2048)]),
  sort_order: z.coerce.number().int().min(0).max(9999),
});

function validateMediaUrl(provider: "youtube" | "vimeo" | "mp4", raw: string) {
  const url = new URL(raw);
  if (url.protocol !== "https:") throw new Error("O endereço do vídeo deve utilizar HTTPS.");
  const host = url.hostname.toLowerCase();
  if (provider === "youtube" && !["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"].includes(host)) {
    throw new Error("Para YouTube, utilize youtube.com ou youtu.be.");
  }
  if (provider === "vimeo" && !["vimeo.com", "www.vimeo.com", "player.vimeo.com"].includes(host)) {
    throw new Error("Para Vimeo, utilize vimeo.com.");
  }
  if (provider === "mp4" && !url.pathname.toLowerCase().endsWith(".mp4")) {
    throw new Error("O endereço MP4 deve terminar em .mp4.");
  }
}

async function createMarketingMedia(formData: FormData) {
  "use server";
  const parsed = mediaSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description") || "",
    provider: formData.get("provider"),
    media_url: formData.get("media_url"),
    poster_url: formData.get("poster_url") || "",
    sort_order: formData.get("sort_order") || 0,
  });
  if (!parsed.success) throw new Error("Verifique os dados do vídeo e os endereços fornecidos.");
  validateMediaUrl(parsed.data.provider, parsed.data.media_url);
  if (parsed.data.poster_url) {
    const poster = new URL(parsed.data.poster_url);
    if (poster.protocol !== "https:") throw new Error("A imagem de capa deve utilizar HTTPS.");
  }
  const { companyId, userId } = await requireMarketingContext();
  await db.query(
    `insert into public.marketing_media
      (company_id, title, description, provider, media_url, poster_url, sort_order, created_by)
     values ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [companyId, parsed.data.title, parsed.data.description || null, parsed.data.provider,
      parsed.data.media_url, parsed.data.poster_url || null, parsed.data.sort_order, userId],
  );
  revalidatePath("/dashboard/marketing");
  revalidatePath("/");
  revalidatePath("/publicidade");
  redirect("/dashboard/marketing?saved=1");
}

async function toggleMarketingMedia(formData: FormData) {
  "use server";
  const id = z.string().uuid().safeParse(formData.get("id"));
  if (!id.success) throw new Error("Vídeo inválido.");
  const { companyId } = await requireMarketingContext();
  await db.query(
    "update public.marketing_media set is_published = not is_published, updated_at = now() where id = $1 and company_id = $2",
    [id.data, companyId],
  );
  revalidatePath("/dashboard/marketing");
  revalidatePath("/");
  revalidatePath("/publicidade");
}

export default async function MarketingPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const query = await searchParams;
  const { companyId } = await requireMarketingContext();
  const result = await db.query(
    "select id, title, description, provider, media_url, is_published, sort_order, created_at from public.marketing_media where company_id = $1 order by sort_order asc, created_at desc limit 100",
    [companyId],
  );
  const media = result.rows as { id: string; title: string; description: string | null; provider: string; media_url: string; is_published: boolean; sort_order: number; created_at: Date }[];

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5">
          <div><p className="text-xs font-bold uppercase tracking-[.2em] text-orange-600">D.PEDRO SOLUÇÕES · ERP</p><h1 className="mt-1 text-2xl font-bold">Vídeos e publicidade</h1></div>
          <Link href="/dashboard" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-50">← Painel ERP</Link>
        </div>
      </header>
      <div className="mx-auto grid max-w-7xl gap-7 px-5 py-8 lg:grid-cols-[0.9fr_1.1fr]">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold">Adicionar vídeo publicitário</h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">Cole um link público do YouTube, Vimeo ou um ficheiro MP4 alojado em HTTPS. Os vídeos ficam ocultos até serem publicados.</p>
          {query.saved === "1" && <p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">Vídeo registado. Pode publicá-lo na lista ao lado.</p>}
          <form action={createMarketingMedia} className="mt-5 grid gap-4">
            <label className="grid gap-1 text-sm font-medium">Título *<input name="title" required minLength={3} maxLength={160} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" placeholder="Apresentação institucional D.PEDRO" /></label>
            <label className="grid gap-1 text-sm font-medium">Descrição<textarea name="description" rows={3} maxLength={1500} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" placeholder="Descreva a campanha ou o produto apresentado." /></label>
            <label className="grid gap-1 text-sm font-medium">Plataforma<select name="provider" className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal"><option value="youtube">YouTube</option><option value="vimeo">Vimeo</option><option value="mp4">Vídeo MP4 (HTTPS)</option></select></label>
            <label className="grid gap-1 text-sm font-medium">URL do vídeo *<input name="media_url" type="url" required maxLength={2048} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" placeholder="https://youtu.be/..." /></label>
            <label className="grid gap-1 text-sm font-medium">URL da imagem de capa (opcional)<input name="poster_url" type="url" maxLength={2048} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" placeholder="https://..." /></label>
            <label className="grid gap-1 text-sm font-medium">Ordem de apresentação<input name="sort_order" type="number" min="0" max="9999" defaultValue="0" className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" /></label>
            <button className="rounded-lg bg-orange-600 px-5 py-3 text-sm font-bold text-white hover:bg-orange-700">Guardar vídeo</button>
          </form>
          <p className="mt-4 text-xs leading-5 text-slate-500">O painel guarda links, títulos e capas. O carregamento de ficheiros diretamente do computador e o armazenamento R2 serão ligados numa etapa própria, após configurar o bucket e as credenciais Cloudflare.</p>
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3"><div><h2 className="text-lg font-bold">Biblioteca de campanhas</h2><p className="mt-1 text-sm text-slate-500">Até 100 vídeos da empresa.</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold">{media.length} vídeos</span></div>
          {media.length === 0 ? <p className="mt-6 rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">Ainda não existem vídeos registados.</p> : <div className="mt-5 space-y-3">{media.map((item) => <article key={item.id} className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{item.title}</h3><span className={item.is_published ? "rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700" : "rounded-full bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700"}>{item.is_published ? "Publicado" : "Rascunho"}</span></div><p className="mt-1 break-all text-xs text-slate-500">{item.provider} · {item.media_url}</p>{item.description && <p className="mt-2 text-sm text-slate-600">{item.description}</p>}</div><form action={toggleMarketingMedia}><input type="hidden" name="id" value={item.id}/><button className="shrink-0 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-50">{item.is_published ? "Retirar do website" : "Publicar no website"}</button></form></article>)}</div>}
        </section>
      </div>
    </main>
  );
}
