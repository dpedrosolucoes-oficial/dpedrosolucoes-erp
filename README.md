# D.PEDRO SOLUÇÕES — ERP

Plataforma integrada de gestão empresarial da **D.PEDRO SOLUÇÕES — Comércio e Prestação de Serviços, Lda.**, com foco inicial em Angola.

> Estado: fundação técnica em migração para Neon + Better Auth. Ainda não é um ERP pronto para produção.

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

8. Depois de as tabelas Better Auth existirem, aplique `db/migrations/001_business_schema.sql` no SQL Editor do Neon.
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
- O dashboard valida a sessão no servidor.
- O registo não concede automaticamente associação à empresa nem privilégios administrativos.
- Os dados empresariais são separados por `company_id`; antes de lançar CRUDs, cada operação tem de validar no servidor a empresa e o papel do utilizador.
- Esta fundação ainda não implementa políticas completas de autorização multiempresa, SMTP, onboarding, nem os módulos operacionais do ERP.

## Migrações

- Better Auth: `npx auth@latest migrate`.
- Tabelas empresariais: `db/migrations/001_business_schema.sql`.

## Idiomas

Português (padrão), inglês e francês. A estrutura inicial está em `src/lib/i18n.ts`.
