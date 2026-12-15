# D.PEDRO SOLUÇÕES — ERP

Plataforma integrada de gestão empresarial da **D.PEDRO SOLUÇÕES — Comércio e Prestação de Serviços, Lda.**, com foco inicial em Angola.

> Estado: fundação técnica em migração para Neon + Better Auth. A interface inicial dos módulos está criada; o ERP ainda não está pronto para produção.

## Tecnologias

- Next.js 15, React 19 e TypeScript.
- Neon PostgreSQL (ligação exclusivamente no servidor).
- Better Auth para autenticação e sessões.
- Nodemailer/SMTP para recuperação de palavra-passe.
- Tailwind CSS 4, Zod e GitHub Actions.

## Configuração

1. Instale Node.js 22 e npm.
2. Copie `.env.example` para `.env.local`.
3. No Neon Console, abra **Connect**, escolha a branch, base de dados e role e copie a ligação pooled. Coloque-a em `DATABASE_URL`. Nunca a publique no Git.
4. Gere `BETTER_AUTH_SECRET` com pelo menos 32 caracteres aleatórios.
5. Configure `NEXT_PUBLIC_SITE_URL` e `BETTER_AUTH_URL` com o endereço real da aplicação.
6. Configure SMTP para permitir recuperação de palavra-passe.
7. Execute:

```bash
npm install
npx auth@latest migrate
```

8. Depois de as tabelas Better Auth existirem, aplique no SQL Editor do Neon, pela ordem:
   - `db/migrations/001_business_schema.sql`
   - `db/migrations/002_operational_modules.sql`
   - `db/migrations/003_hr_billing_accounting.sql`
   - `db/migrations/004_billing_payments_and_accounting_plan.sql`
   - `db/migrations/005_hr_payroll_attendance.sql`
9. Execute `npm run dev`.

## Variáveis privadas

- `DATABASE_URL`: ligação pooled do Neon, apenas no servidor.
- `BETTER_AUTH_SECRET`: segredo de assinatura de sessões.
- `SMTP_*`: credenciais do serviço de e-mail; nunca incluir no Git.
- `NEXT_PUBLIC_SITE_URL`: URL pública da aplicação.
- `BETTER_AUTH_URL`: URL base dos endpoints de autenticação.

## Segurança e estado

- Nunca enviar `.env.local`, tokens, chaves privadas ou dados reais para o Git.
- A ligação à base de dados nunca usa prefixo `NEXT_PUBLIC_`.
- O dashboard e as páginas dos módulos validam a sessão no servidor.
- O registo não concede automaticamente associação à empresa nem privilégios administrativos.
- Os registos operacionais usam `company_id`; as relações entre documentos, clientes, fornecedores e produtos são limitadas à mesma empresa por chaves compostas.
- As operações de escrita são executadas por ações no servidor, com validação de sessão, empresa e papel; continuam sujeitas a testes de integração antes de produção.
- Módulos implementados: clientes, fornecedores, produtos, inventário, vendas e cotações, encomendas e receção de compras, finanças, relatórios, Recursos Humanos (colaboradores, ausências, assiduidade e processamento salarial interno), faturação interna e contabilidade.

## Migrações

1. Better Auth: `npx auth@latest migrate`.
2. Estrutura empresarial: `db/migrations/001_business_schema.sql`.
3. Módulos operacionais: `db/migrations/002_operational_modules.sql`.
4. Recursos Humanos, faturação e contabilidade: `db/migrations/003_hr_billing_accounting.sql`.
5. Recebimentos e plano de contas: `db/migrations/004_billing_payments_and_accounting_plan.sql`.
6. Férias, assiduidade e processamento salarial: `db/migrations/005_hr_payroll_attendance.sql`.

Os módulos são funcionalidades internas em validação. A emissão fiscal certificada, retenções legais e regras de processamento salarial exigem integração e validação profissional local.

## Idiomas

Português (padrão), inglês e francês. As traduções iniciais estão em `src/lib/i18n.ts`.
