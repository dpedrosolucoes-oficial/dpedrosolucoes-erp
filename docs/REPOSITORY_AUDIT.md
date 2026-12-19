# Auditoria técnica — ERP principal D.PEDRO SOLUÇÕES

**Data:** 19/12/2026  
**Branch:** `docs/auditoria-tecnica-2026-12`  
**Estado:** auditoria documental e estrutural inicial. Não declarar produção operacional.

## 1. Papel do repositório

Este é o repositório principal do ERP integrado da D.PEDRO SOLUÇÕES. Deve continuar a ser a referência para processos empresariais, dados, autenticação e integrações. Não criar um segundo ERP nem apagar migrações ou módulos existentes.

## 2. Stack e estrutura observadas

- React 19, TypeScript e estrutura de aplicação compatível com Next.js App Router.
- Build e execução atualmente configurados com Vite/Vinext e adaptador Cloudflare.
- Better Auth para autenticação; PostgreSQL via `pg`; Nodemailer para recuperação de palavra-passe.
- Tailwind CSS, Zod, ESLint, TypeScript e GitHub Actions.
- `src/app`: website, autenticação, catálogo, contactos, dashboard, projetos, documentos de fornecedores, compras, vendas, stock, finanças, RH, e-commerce, marketing e configurações.
- `src/lib`: autenticação, acesso à base de dados e internacionalização.
- `db/migrations`: migrações PostgreSQL; `database/migrations`: migrações complementares.
- `.github/workflows`: CI, preparação e publicação Cloudflare.

## 3. Módulos encontrados

- Website público, empresa, serviços, catálogo e publicidade.
- Autenticação, registo, recuperação de palavra-passe e configuração do proprietário.
- Dashboard e atividade administrativa.
- CRM/contactos e gestão de utilizadores.
- Produtos, serviços, catálogo de fornecedores e documentos.
- Compras, receção de mercadorias, logística de importação e custos de importação.
- Vendas, encomendas, e-commerce e faturação.
- Inventário/movimentos de stock.
- Financeiro e contabilidade.
- Trabalhadores/RH e processamento relacionado.
- Projetos e tarefas.
- Marketing, testemunhos e relatórios.

A lista representa rotas e ficheiros encontrados. A cobertura funcional, permissões e integração real de cada fluxo ainda exigem testes ponta a ponta.

## 4. Dados e migrações

O README do projeto regista 31 migrações no histórico do Supabase e 52 tabelas no schema público. O ledger remoto é a fonte de verdade: a presença de um ficheiro SQL no GitHub não prova que tenha sido aplicado. Não renumerar nem reaplicar migrações sem comparar o histórico remoto.

O README também regista produtos e serviços existentes e uma importação de catálogo de fornecedores ainda pendente. Antes de publicar preços, validar fornecedor, SKU, moeda, custo, disponibilidade, condições comerciais e custos logísticos. A margem comercial aprovada de 25% não autoriza inventar câmbio, frete, seguro, direitos ou impostos.

## 5. Bloqueios e riscos críticos identificados

1. O README declara que o Worker Cloudflare existente ainda não serve a aplicação ERP real ligada à base de dados; a pré-visualização antiga é demonstrativa e usa armazenamento local. Não introduzir dados reais nessa pré-visualização.
2. O middleware observado verifica a presença de cookie de sessão para proteger `/dashboard`, mas não valida ali o papel do utilizador. A autorização efetiva tem de ocorrer no servidor em cada ação/consulta sensível.
3. O README descreve uma proposta de utilizador PostgreSQL com `BYPASSRLS`. Esta capacidade contorna Row Level Security e exige revisão de segurança independente, privilégio mínimo e validação rigorosa de tenant/empresa em todas as operações. Não criar esse utilizador nem publicar a ligação sem rever o desenho de segurança.
4. O código de base de dados depende do binding Hyperdrive no Cloudflare ou de `DATABASE_URL` local. A ligação de produção e os segredos ainda precisam de validação no ambiente.
5. Recuperação por e-mail depende de SMTP configurado; não anunciar essa função como funcional antes de teste real.
6. O próprio README assinala que políticas RLS tenant-safe devem ser revistas antes de expor a Data API.

## 6. Ordem técnica recomendada

1. Auditar ações server-side, queries SQL, autenticação e autorização por papel e empresa.
2. Rever RLS, privilégios PostgreSQL, isolamento multiempresa e trilho de auditoria.
3. Confirmar Hyperdrive, secrets e variáveis sem expor credenciais.
4. Executar lint, typecheck, build e testes automatizados.
5. Testar autenticação, catálogo, pedidos, compras, vendas, stock, finanças, RH e projetos em ambiente de homologação.
6. Importar catálogos com deduplicação e registo de origem.
7. Publicar o Worker real apenas após testes e verificação HTTP das rotas.

## 7. Regra de integridade

Indicadores financeiros, vendas, stock, encomendas e projetos devem vir de registos reais. Não utilizar dados fictícios em dashboards operacionais. Dados de teste devem estar identificados e isolados.
