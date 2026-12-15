# D.PEDRO SOLUÇÕES — ERP

Plataforma integrada de gestão empresarial da **D.PEDRO SOLUÇÕES — Comércio e Prestação de Serviços, Lda.**, com foco inicial em Angola.

> Estado: aplicação Next.js em preparação para publicação no Railway com PostgreSQL. A interface e vários módulos estão implementados, mas o ERP ainda exige configuração da infraestrutura, migrações, testes de integração e validação funcional antes de produção.

## Tecnologias

- Next.js 15, React 19 e TypeScript.
- PostgreSQL (pacote pg), executado no servidor.
- Better Auth para autenticação e sessões.
- Nodemailer/SMTP para recuperação de palavra-passe.
- Tailwind CSS 4, Zod e GitHub Actions.
- Railway como destino de alojamento da aplicação e do PostgreSQL.

## Desenvolvimento local

1. Instale Node.js 22 e npm.
2. Copie .env.example para .env.local.
3. Preencha as variáveis locais com credenciais de desenvolvimento. Nunca coloque segredos no Git.
4. Instale dependências e valide o código:

```bash
npm install
npm run lint
npm run typecheck
npm run build
npm run dev
```

## Publicação no Railway

Consulte o guia completo em [docs/RAILWAY_DEPLOY.md](docs/RAILWAY_DEPLOY.md).

Resumo:
1. Criar um projeto Railway e ligar o serviço Web ao repositório GitHub dpedrosolucoes-oficial/dpedrosolucoes-erp, branch main.
2. Adicionar um serviço PostgreSQL no mesmo projeto.
3. No serviço Web, criar uma variável de referência DATABASE_URL para a variável DATABASE_URL do serviço PostgreSQL.
4. Configurar BETTER_AUTH_SECRET, BETTER_AUTH_URL, NEXT_PUBLIC_SITE_URL, PUBLIC_CATALOG_COMPANY_ID e as variáveis SMTP.
5. Usar npm run build como comando de build e npm start como comando de arranque, se a deteção automática não os definir.
6. Gerar um domínio público para o serviço Web e atualizar as URLs de autenticação para esse domínio.
7. Aplicar as migrações apenas depois de rever a ordem, confirmar a base de dados de destino e criar uma cópia de segurança.

O Railway disponibiliza DATABASE_URL no serviço PostgreSQL. Use uma variável de referência no serviço Web, em vez de copiar manualmente a password ou a string de ligação.

## Variáveis privadas

- DATABASE_URL: ligação PostgreSQL, apenas no servidor.
- BETTER_AUTH_SECRET: segredo aleatório com pelo menos 32 caracteres.
- BETTER_AUTH_URL: URL pública base usada pelo Better Auth.
- NEXT_PUBLIC_SITE_URL: URL pública da aplicação.
- PUBLIC_CATALOG_COMPANY_ID: UUID da empresa ERP que recebe pedidos do catálogo público.
- SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_FROM: serviço de e-mail para recuperação de palavra-passe.

Nunca enviar .env.local, tokens, chaves privadas ou credenciais para o Git.

## Migrações PostgreSQL

As migrações estão atualmente em duas pastas por razões históricas. Não apagar nem renumerar ficheiros durante a mudança de alojamento.

1. Executar primeiro o esquema Better Auth com npm run auth:migrate, apontando para a base de dados correta.
2. Aplicar, por ordem, os ficheiros de db/migrations/:
   - 001_business_schema.sql
   - 002_operational_modules.sql
   - 003_hr_billing_accounting.sql
   - 004_billing_payments_and_accounting_plan.sql
   - 005_hr_payroll_attendance.sql
   - 006_contact_messages.sql
3. Aplicar depois os ficheiros de database/migrations/:
   - 004_quotation_requests.sql
   - 005_public_quotation_tenant.sql

A migração de pedidos públicos depende de public.companies, criada pela primeira migração empresarial. Antes de aplicar em qualquer base de dados, rever o estado real das tabelas, confirmar que os ficheiros ainda não foram aplicados e fazer backup. Não configurar estas migrações como comando automático de pré-deploy enquanto não existir um mecanismo de controlo de versões e idempotência validado.

## Segurança e estado funcional

- A ligação à base de dados nunca usa prefixo NEXT_PUBLIC_.
- O dashboard e as páginas dos módulos validam a sessão no servidor.
- O registo não concede automaticamente associação à empresa nem privilégios administrativos.
- Os registos operacionais usam company_id; as operações devem continuar sujeitas a testes de integração.
- Módulos existentes: clientes, fornecedores, produtos, inventário, vendas e cotações, encomendas e receção de compras, finanças, relatórios, Recursos Humanos, faturação interna e contabilidade.
- A emissão fiscal certificada, retenções legais e regras de processamento salarial exigem integração e validação profissional local.

## Idiomas

Português (padrão), inglês e francês. As traduções iniciais estão em src/lib/i18n.ts.
