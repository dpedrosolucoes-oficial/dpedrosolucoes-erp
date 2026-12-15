import { db } from "@/lib/db";

type MarketingMedia = {
  id: string;
  title: string;
  description: string | null;
  provider: "youtube" | "vimeo" | "mp4";
  media_url: string;
  poster_url: string | null;
};

function safeVideoSource(item: MarketingMedia): string | null {
  try {
    const url = new URL(item.media_url);
    if (url.protocol !== "https:") return null;
    const host = url.hostname.toLowerCase();
    if (item.provider === "youtube") {
      if (!["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"].includes(host)) return null;
      const id = host === "youtu.be" ? url.pathname.split("/").filter(Boolean)[0] : url.searchParams.get("v") || url.pathname.split("/").filter(Boolean).slice(-1)[0];
      return id && /^[a-zA-Z0-9_-]{6,20}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
    if (item.provider === "vimeo") {
      if (!["vimeo.com", "www.vimeo.com", "player.vimeo.com"].includes(host)) return null;
      const id = url.pathname.split("/").filter(Boolean).at(-1);
      return id && /^\d{5,15}$/.test(id) ? `https://player.vimeo.com/video/${id}` : null;
    }
    return url.pathname.toLowerCase().endsWith(".mp4") ? url.toString() : null;
  } catch {
    return null;
  }
}

export async function VideosPublicos() {
  const companyId = process.env.PUBLIC_CATALOG_COMPANY_ID;
  let videos: MarketingMedia[] = [];
  if (companyId && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(companyId)) {
    try {
      const result = await db.query(
        `select id, title, description, provider, media_url, poster_url
         from public.marketing_media
         where company_id = $1 and is_published = true
           and (starts_at is null or starts_at <= now())
           and (ends_at is null or ends_at > now())
         order by sort_order asc, created_at desc limit 12`,
        [companyId],
      );
      videos = result.rows as MarketingMedia[];
    } catch (error) {
      console.error("Não foi possível carregar os vídeos publicitários:", error);
    }
  }

  return (
    <section id="publicidade" className="bg-[#f4f7fb]">
      <div className="mx-auto max-w-7xl px-5 py-16 sm:py-20">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-orange-600">D.PEDRO SOLUÇÕES · Multimédia</p>
        <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#12243a]">Vídeos e campanhas publicitárias</h2>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-500">Conheça os nossos produtos, soluções técnicas e serviços através dos conteúdos audiovisuais da empresa.</p>
        {videos.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <span className="text-3xl" aria-hidden="true">▶</span>
            <h3 className="mt-3 font-semibold text-[#12243a]">Em breve: vídeos publicitários</h3>
            <p className="mt-2 text-sm text-slate-500">A equipa poderá publicar campanhas no painel ERP assim que a biblioteca multimédia estiver configurada.</p>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {videos.map((video) => {
              const source = safeVideoSource(video);
              if (!source) return null;
              return (
                <article key={video.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="aspect-video bg-[#101f33]">
                    {video.provider === "mp4" ? (
                      <video className="h-full w-full object-contain" controls preload="metadata" poster={video.poster_url || undefined}>
                        <source src={source} type="video/mp4" />
                        O seu navegador não suporta vídeo HTML5.
                      </video>
                    ) : (
                      <iframe className="h-full w-full" src={source} title={video.title} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen />
                    )}
                  </div>
                  <div className="p-5">
                    <h3 className="font-bold text-[#12243a]">{video.title}</h3>
                    {video.description && <p className="mt-2 text-sm leading-6 text-slate-500">{video.description}</p>}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
