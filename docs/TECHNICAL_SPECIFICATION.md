# Especificação técnica — ERP D.PEDRO SOLUÇÕES

## 1. Objetivo

Manter e evoluir o ERP empresarial integrado da D.PEDRO SOLUÇÕES, em Angola, ligando o website e os processos internos a uma fonte de dados consistente. O produto deve suportar operação comercial B2B/B2C, em português, inglês e francês, com permissões por utilizador e empresa.

## 2. Arquitetura atualmente observada

- Interface e rotas: React 19, TypeScript e estrutura App Router.
- Desenvolvimento/build: Vite e Vinext, com adaptador Cloudflare.
- Servidor: ações e rotas da aplicação; não confiar em validações exclusivamente no browser.
- Autenticação: Better Auth com PostgreSQL.
- Persistência: PostgreSQL no projeto Supabase.
- Acesso à base de dados: biblioteca `pg`; binding Hyperdrive previsto no Worker.
- E-mail: Nodemailer/SMTP para recuperação de palavra-passe.
- Qualidade: ESLint, TypeScript e GitHub Actions.
- Validação de entradas: Zod.

Esta é a arquitetura indicada pelos ficheiros atuais; a ligação de produção e os testes operacionais têm de ser confirmados no ambiente Cloudflare.

## 3. Princípios arquiteturais

1. **Fonte única de verdade:** produtos, clientes, fornecedores, pedidos, stock, finanças e projetos residem no backend autorizado.
2. **Servidor como fronteira de confiança:** validar sessão, papel, empresa, propriedade do registo e estado do processo em cada operação sensível.
3. **Multiempresa:** cada registo empresarial deve estar associado ao tenant correto e as consultas devem filtrar por esse contexto.
4. **Transações:** operações compostas, como faturar uma venda e movimentar stock, devem ser atómicas ou coordenadas com estados explícitos.
5. **Rastreabilidade:** alterações relevantes devem identificar utilizador, data, origem e motivo.
6. **Sem dados inventados:** dashboards e relatórios devem refletir dados persistidos e filtros transparentes.
7. **Compatibilidade:** alterações ao schema devem ser incrementais e acompanhadas de migração reversível quando possível.
8. **Segredos fora do código:** credenciais apenas em variáveis protegidas do ambiente.

## 4. Contextos de domínio

- Identidade, utilizadores, perfis e permissões.
- Empresa, clientes, fornecedores e CRM.
- Catálogo, produtos, serviços e preços.
- Compras, receção, importação e custos.
- Vendas, orçamentos, encomendas e faturação.
- Stock, armazéns e movimentos.
- Tesouraria, financeiro e contabilidade.
- Recursos humanos.
- Projetos, obras, tarefas e custos.
- Website, marketing, conteúdos e e-commerce.

Os nomes e relações finais devem seguir o schema e as migrações existentes; não criar tabelas paralelas sem análise de compatibilidade.

## 5. Integração website–ERP

- O website consulta apenas dados públicos explicitamente autorizados.
- Pedidos de contacto e orçamento entram por endpoints server-side com validação, proteção antiabuso e registo.
- O catálogo público não deve expor custo de aquisição, margens internas, documentos de fornecedor ou dados privados.
- A criação de encomenda deve validar preço, disponibilidade e identidade no servidor.
- Não expor credenciais PostgreSQL, chaves privilegiadas ou tokens de integração no JavaScript do cliente.

## 6. Preços e importação de fornecedores

Para cada referência importada, guardar fornecedor, SKU original, descrição, variante, unidade, moeda, custo de origem, validade, MOQ, garantia, Incoterm e documento-fonte. Deduplicar por fornecedor e referência.

A margem comercial aprovada de 25% deve ser aplicada somente à base de custo confirmada. Câmbio, frete, seguro, taxas, direitos, IVA de importação e entrega são componentes separados e só entram no cálculo quando documentados/aprovados. Itens incompletos permanecem “sob cotação”.

## 7. Internacionalização

A interface deve manter mensagens em pt, en e fr sem duplicar lógica de negócio. Valores monetários devem manter moeda explícita e regras de formatação localizadas. Datas e números devem ser apresentados de acordo com locale, sem alterar o valor armazenado.

## 8. Ambientes

- **Local:** desenvolvimento isolado com credenciais de teste.
- **CI:** lint, typecheck, build e testes automatizados.
- **Homologação:** base e credenciais separadas; dados de teste identificados.
- **Produção:** Cloudflare Worker real, binding Hyperdrive validado, Better Auth e SMTP configurados, políticas de acesso aprovadas e monitorização ativa.

Não usar a pré-visualização HTML antiga como ERP operacional.

## 9. Requisitos não funcionais

- Segurança por padrão e privilégio mínimo.
- Integridade transacional de stock, faturação e finanças.
- Logs sem passwords, tokens ou dados pessoais desnecessários.
- Recuperação de falhas e cópias de segurança verificadas.
- Desempenho adequado em dispositivos móveis e ligações de rede variáveis.
- Acessibilidade, compatibilidade de navegadores e interface responsiva.
- Testes automatizados de fluxos críticos.

## 10. Critérios de aceite para produção

- Build e verificações CI passam.
- Autenticação e autorização testadas com perfis diferentes.
- Isolamento multiempresa validado com testes negativos.
- RLS e privilégios PostgreSQL revistos.
- Hyperdrive e segredos confirmados sem exposição.
- Fluxos comerciais, stock, finanças e projetos testados em homologação.
- Recuperação de palavra-passe testada com SMTP real.
- Backup e procedimento de recuperação documentados.
- URL pública verificada com teste HTTP e teste funcional.
