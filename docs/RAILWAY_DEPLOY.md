# Publicação do ERP no Railway

Este procedimento mantém o código no repositório GitHub existente. Não cria um repositório novo e não elimina o alojamento antigo nem qualquer base de dados.

## 1. Criar o projeto e ligar o GitHub

1. Entre em https://railway.com/ e crie um projeto.
2. Escolha implementar a partir de um repositório GitHub.
3. Selecione dpedrosolucoes-oficial/dpedrosolucoes-erp e a branch main.
4. Confirme que o diretório raiz do serviço é a raiz do repositório.
5. A aplicação usa Next.js 15 e tem os scripts npm run build e npm start. Se Railway não detetar automaticamente os comandos, configure:
   - Build command: npm run build
   - Start command: npm start
   - Node: 22

A integração GitHub requer que a conta Railway seja ligada ao GitHub e que o acesso ao repositório seja autorizado no próprio fluxo Railway.

## 2. Adicionar PostgreSQL

1. No mesmo projeto Railway, selecione New → Database → PostgreSQL.
2. Aguarde a criação e o estado saudável do serviço PostgreSQL.
3. No serviço Web, abra Variables.
4. Adicione uma variável de referência chamada DATABASE_URL, apontando para DATABASE_URL do serviço PostgreSQL.
5. Não copie credenciais para o código, para o README ou para mensagens de chat.

O PostgreSQL do Railway disponibiliza variáveis como PGHOST, PGPORT, PGUSER, PGPASSWORD, PGDATABASE e DATABASE_URL. A ligação interna entre serviços deve usar a referência privada disponibilizada pelo Railway.

## 3. Configurar variáveis da aplicação

No serviço Web, configurar:

- DATABASE_URL: referência para PostgreSQL.
- BETTER_AUTH_SECRET: segredo aleatório forte, com pelo menos 32 caracteres.
- BETTER_AUTH_URL: domínio público final do serviço Web.
- NEXT_PUBLIC_SITE_URL: o mesmo domínio público final.
- PUBLIC_CATALOG_COMPANY_ID: UUID da empresa criada em public.companies.
- SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_FROM: credenciais SMTP para recuperação de palavra-passe.

O domínio público pode ser gerado em Settings → Networking → Generate Domain. Depois de o gerar, atualizar as duas URLs de autenticação e voltar a implementar a aplicação.

## 4. Base de dados e migrações — etapa controlada

**Não executar migrações automaticamente no primeiro deploy.**

1. Confirmar que a base de dados é a nova base Railway e não contém dados que devam ser preservados.
2. Criar uma cópia de segurança antes de qualquer alteração.
3. Aplicar o schema Better Auth com npm run auth:migrate, usando a ligação da base de dados de destino.
4. Aplicar, por ordem, db/migrations/001_business_schema.sql até 006_contact_messages.sql.
5. Aplicar depois database/migrations/004_quotation_requests.sql e database/migrations/005_public_quotation_tenant.sql.
6. Rever erros, constraints, tabelas e índices. Não repetir uma migração sem confirmar se a execução anterior foi parcial ou concluída.
7. Criar ou identificar a empresa em public.companies e configurar o respetivo UUID em PUBLIC_CATALOG_COMPANY_ID.

A lista detalhada e as dependências encontram-se em db/migrations/README.md e no README da raiz.

## 5. Verificação de produção

- Confirmar que o build e o processo de arranque terminam sem erros.
- Abrir a página inicial, catálogo, contactos, login e dashboard.
- Testar a ligação PostgreSQL e as operações de leitura/escrita com uma conta de teste.
- Testar o envio de pedidos de cotação e mensagens de contacto.
- Testar recuperação de palavra-passe depois de configurar SMTP.
- Confirmar isolamento entre empresas e permissões por função.
- Rever logs e configurar backups e retenção de acordo com a política da empresa.

O estado deployed não significa que o ERP esteja pronto para uso empresarial. A entrada em produção depende da conclusão destes testes.

## 6. Migração e desativação dos serviços antigos

Não apagar nem desativar Neon ou Netlify até:
- a aplicação estar acessível no domínio Railway;
- a base de dados Railway estar validada;
- os dados necessários terem sido migrados e conferidos;
- os backups terem sido testados;
- os fluxos de autenticação e operações principais terem passado nos testes.

## Documentação oficial

- Railway — https://railway.com/guides/nextjs
- Railway PostgreSQL — https://docs.railway.com/databases/postgresql
- Railway Quick Start — https://docs.railway.com/quick-start
