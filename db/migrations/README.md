# Migrações PostgreSQL — D.PEDRO SOLUÇÕES ERP

As migrações são aplicadas na base PostgreSQL Supabase do projeto `dpedrosolucoes-erp`. O histórico do Supabase é a fonte de verdade para determinar o que já foi executado.

## Estado confirmado

O ledger Supabase consultado em 15-12-2026 contém estas 9 migrações:

| Migração | Estado no Supabase |
|---|---|
| 001_business_schema | Aplicada |
| 002_operational_modules | Aplicada |
| 003_hr_billing_accounting | Aplicada |
| 004_restrict_rls_auto_enable | Aplicada |
| 005_billing_payments_and_accounting_plan | Aplicada |
| 007_contact_messages | Aplicada |
| 008_quotation_requests | Aplicada |
| 009_public_quotation_tenant | Aplicada |
| 010_hr_operational_extensions | Aplicada |
| 011_marketing_media | Aplicada |

A migração 006 não aparece no ledger. Não renumerar nem assumir que um ficheiro local foi aplicado apenas por existir no repositório. Confirmar sempre o ledger antes de qualquer alteração.

## Tabelas verificadas

O schema `public` contém 29 tabelas, incluindo empresas, perfis, clientes, fornecedores, produtos, armazéns, movimentos de stock, cotações, vendas, compras, finanças, auditoria, colaboradores, faturação interna, pagamentos, plano de contas, mensagens de contacto, pedidos de cotação, férias, assiduidade e processamento salarial.

Na última verificação, todas as 28 tabelas tinham RLS ativado e estavam vazias. **Ainda não foram confirmadas políticas RLS por tabela.** Não disponibilizar acesso público nem criar políticas genéricas. Cada política deve isolar dados por empresa e validar a identidade/associação do utilizador.

## Better Auth

As tabelas de autenticação Better Auth ainda não foram confirmadas no schema `public`. A migração Better Auth depende de uma ligação PostgreSQL privada válida. Não executar `npm run auth:migrate` até confirmar a base de dados de destino e o ambiente de execução.

## Procedimento seguro para novas migrações

1. Confirmar o projeto e a base de dados de destino.
2. Consultar o ledger de migrações e o schema atual.
3. Fazer backup antes de alterações com dados reais.
4. Rever SQL, chaves estrangeiras, índices, RLS e isolamento por `company_id`.
5. Aplicar uma migração de cada vez.
6. Confirmar o resultado no catálogo PostgreSQL e no ledger.
7. Registar no GitHub o ficheiro e a documentação correspondente.

Não configurar migrações como comando automático de pré-deploy até existir um mecanismo de controlo de versões e uma execução de teste comprovada.

## Verificação SQL

```sql
select schemaname, tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by tablename;

select *
from supabase_migrations.schema_migrations
order by version;
```

Não partilhar `DATABASE_URL`, passwords, tokens ou outros segredos em commits, issues ou mensagens.


## Publicidade e vídeos

`011_marketing_media` adiciona a biblioteca de vídeos e campanhas. A tabela tem RLS ativo e não possui políticas públicas; a aplicação usa consultas PostgreSQL server-side com `company_id`. A publicação pública limita-se a registos publicados e dentro do período de campanha. O upload de ficheiros ainda não está configurado: usar URLs HTTPS do YouTube, Vimeo ou MP4.

## 018 — Gestão completa de projetos

`018_project_management_complete.sql` amplia o módulo de projetos existente sem o recriar. Acrescenta classificação e localização do projeto, objetivos, responsável e orçamento aprovado; liga projetos a cotações, vendas, compras, movimentos de stock, faturação e transações financeiras; e cria estruturas para marcos, equipas, materiais, medições e documentos. As novas tabelas mantêm RLS ativo e políticas por empresa/perfil.
