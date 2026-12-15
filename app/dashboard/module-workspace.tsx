"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

type ModuleItem = {
  href: string;
  title: string;
  description: string;
  icon: string;
  group: "Comercial" | "Operações" | "Administração";
  keywords: string;
  status: "Disponível" | "Em preparação";
};

const filters = ["Todos", "Comercial", "Operações", "Administração"] as const;

export function ModuleWorkspace({ modules }: { modules: ModuleItem[] }) {
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<(typeof filters)[number]>("Todos");

  const visibleModules = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("pt");
    return modules.filter((item) => {
      const matchesGroup = activeFilter === "Todos" || item.group === activeFilter;
      const searchable = `${item.title} ${item.description} ${item.keywords}`.toLocaleLowerCase("pt");
      return matchesGroup && (!normalized || searchable.includes(normalized));
    });
  }, [activeFilter, modules, query]);

  return (
    <section className="module-workspace" aria-labelledby="modules-heading">
      <div className="module-heading">
        <div>
          <p className="eyebrow">ESPAÇO DE TRABALHO</p>
          <h2 id="modules-heading">Os seus módulos</h2>
          <p className="section-description">Aceda às áreas comerciais, operacionais e administrativas.</p>
        </div>
        <span className="module-count">{visibleModules.length} de {modules.length} módulos</span>
      </div>

      <div className="module-toolbar">
        <label className="module-search">
          <span aria-hidden="true">⌕</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Pesquisar módulos..."
            aria-label="Pesquisar módulos"
          />
          {query && <button type="button" onClick={() => setQuery("")} aria-label="Limpar pesquisa">×</button>}
        </label>
        <div className="module-filters" aria-label="Filtrar módulos">
          {filters.map((filter) => (
            <button
              key={filter}
              type="button"
              className={activeFilter === filter ? "filter-chip is-active" : "filter-chip"}
              aria-pressed={activeFilter === filter}
              onClick={() => setActiveFilter(filter)}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      {visibleModules.length ? (
        <div className="module-grid">
          {visibleModules.map((item) => (
            <Link key={item.href} href={item.href} className="module-card">
              <div className="module-card-top">
                <span className="module-icon" aria-hidden="true">{item.icon}</span>
                <span className={item.status === "Disponível" ? "status-pill status-ready" : "status-pill"}>
                  {item.status}
                </span>
              </div>
              <div>
                <span className="module-group">{item.group}</span>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </div>
              <span className="module-open">Abrir módulo <span aria-hidden="true">→</span></span>
            </Link>
          ))}
        </div>
      ) : (
        <div className="empty-modules">
          <span aria-hidden="true">⌕</span>
          <h3>Nenhum módulo encontrado</h3>
          <p>Altere a pesquisa ou selecione outra categoria.</p>
          <button type="button" onClick={() => { setQuery(""); setActiveFilter("Todos"); }}>Limpar filtros</button>
        </div>
      )}
    </section>
  );
}
