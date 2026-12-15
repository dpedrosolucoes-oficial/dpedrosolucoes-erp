# D.PEDRO SOLUÇÕES — ERP

Plataforma integrada de gestão empresarial da **D.PEDRO SOLUÇÕES — Comércio e Prestação de Serviços, Lda.**, com foco inicial em Angola.

> Estado: fundação técnica e primeiro esqueleto da aplicação. Ainda não é um ERP pronto para produção.

## Objetivos

- Gestão comercial: clientes, catálogo, cotações, encomendas e vendas.
- Compras e fornecedores.
- Inventário, armazéns e movimentos de stock.
- Finanças, despesas, pagamentos e relatórios.
- Gestão de utilizadores, perfis e permissões.
- Portal público para pedidos de cotação e compra online.
- Interface em português, inglês e francês.

## Tecnologias

- Next.js 15, React 19 e TypeScript.
- Tailwind CSS 4.
- Supabase Auth e PostgreSQL com Row Level Security (RLS).
- Zod para validação.
- GitHub Actions para verificações de qualidade.

## Desenvolvimento local

1. Instale Node.js 22 e npm.
2. Clone o repositório.
3. Copie `.env.example` para `.env.local` e preencha as variáveis do Supabase.
4. Execute:

```bash
npm install
npm run dev
```

Abra http://localhost:3000.

## Segurança

- Nunca enviar `.env.local`, tokens, chaves privadas ou dados reais para o Git.
- A chave `SUPABASE_SERVICE_ROLE_KEY` é exclusivamente de servidor e nunca deve ter prefixo `NEXT_PUBLIC_`.
- O acesso a tabelas permanece bloqueado por RLS até existirem políticas explícitas.
- Rever e testar o isolamento entre empresas antes de introduzir dados reais.

## Configuração Supabase

A migração inicial encontra-se em `supabase/migrations/001_initial_schema.sql`. Deve ser revista e aplicada num projeto Supabase dedicado. Não foram incluídas credenciais nem dados empresariais reais.

## Próximas fases

1. Configurar o projeto Supabase e os URLs de redirecionamento para confirmação e recuperação de conta.
2. Concluir onboarding empresarial e provisionamento administrativo controlado.
3. Definir políticas RLS por empresa e papel, com testes de isolamento.
4. Construir CRUDs de clientes, fornecedores, produtos e armazéns.
5. Implementar cotações, compras, vendas, faturação e movimentos de stock.
6. Integrar pagamentos e notificações após validar fornecedores disponíveis em Angola.
7. Testes funcionais, acessibilidade, auditoria de segurança e publicação.

## Idiomas

Português (padrão), inglês e francês. A estrutura inicial de traduções está em `src/lib/i18n.ts`.
