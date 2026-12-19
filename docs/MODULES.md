# Mapa de módulos — D.PEDRO SOLUÇÕES ERP

**Âmbito:** módulos identificados na estrutura atual do repositório.  
**Regra:** a rota/página existente não prova, por si só, que o processo esteja concluído ou integrado em produção.

## 1. Website público e presença comercial

**Rotas observadas:** `/`, `/empresa`, `/servicos`, `/publicidade`, `/catalogo`, `/contactos`.

Responsabilidades:
- Apresentar a empresa, áreas de atividade, produtos e serviços.
- Permitir consulta pública do catálogo.
- Receber contactos e pedidos de cotação.
- Apresentar publicidade e conteúdos institucionais.

Critérios de validação: conteúdo aprovado, formulários persistidos, validação server-side, proteção contra spam, consentimento/privacidade e experiência móvel.

## 2. Autenticação e utilizadores

**Rotas observadas:** `/login`, `/register`, `/forgot-password`, `/auth/update-password`, `/setup/owner`, `/dashboard/users`.

Responsabilidades:
- Registo e início de sessão.
- Recuperação e atualização de palavra-passe.
- Ativação inicial do proprietário.
- Gestão de utilizadores, perfis e estado de acesso.

Critérios: sessão validada no servidor, autorização por papel e empresa, verificação de e-mail conforme política aprovada, proteção contra abuso e remoção do token inicial após a configuração do proprietário.

## 3. Dashboard e relatórios

**Rotas observadas:** `/dashboard`, `/dashboard/[module]`, `/dashboard/admin-activity-panel`.

Responsabilidades:
- Resumo de atividade operacional.
- Indicadores de vendas, compras, stock, finanças, projetos e orçamentos.
- Atividade administrativa e relatórios.

Critérios: todos os indicadores devem vir da base de dados, com período, moeda, filtros e regras de agregação explícitos. Não apresentar dados de demonstração como dados reais.

## 4. CRM e contactos

**Rotas observadas:** `/dashboard/contacts`, `/dashboard/crm`, `/api/contactos`.

Responsabilidades:
- Registo e acompanhamento de clientes e empresas.
- Histórico de interações e oportunidades.
- Gestão de pedidos de contacto e encaminhamento comercial.

Critérios: deduplicação, consentimento e finalidade de tratamento, histórico auditável e controlo de acesso por empresa.

## 5. Produtos, serviços e catálogo de fornecedores

**Rotas observadas:** `/catalogo`, `/dashboard/supplier-documents`, `/dashboard/supplier-offers`, `/dashboard/software`.

Responsabilidades:
- Produtos e serviços comercializados.
- Catálogos e documentos de fornecedores.
- Comparação de propostas e gestão de referências.
- Pacotes de software e serviços digitais.

Critérios: SKU único no âmbito definido, fornecedor de origem, moeda, custo, unidade, disponibilidade, validade da proposta, garantia e estado de aprovação do preço. Produtos sem preço confirmado devem permanecer sob cotação.

## 6. Compras, receção e importação

**Rotas observadas:** `/dashboard/[module]` (painel de compras), `/dashboard/goods-receipts`, `/dashboard/import-documents`, `/dashboard/import-logistics`, `/dashboard/landed-costs`.

Responsabilidades:
- Pedidos de compra e fornecedores.
- Receção física e controlo de qualidade.
- Documentos e logística de importação.
- Apuramento e aprovação de custos de importação.

Critérios: separar custo de fornecedor de custos de transporte, seguro, taxas, direitos e outros encargos; manter documentos de suporte; não lançar custos estimados como custos finais sem aprovação.

## 7. Vendas, orçamentos e e-commerce

**Rotas observadas:** `/api/cotacoes`, `/dashboard/ecommerce`, painéis de vendas e faturação em `/dashboard/[module]`.

Responsabilidades:
- Pedidos públicos de cotação.
- Conversão de cotação aprovada em encomenda/venda.
- Venda em canais digitais e atendimento comercial.
- Preparação, expedição e entrega.

Critérios: estados de pedido definidos, preços e impostos validados, disponibilidade de stock, histórico de alterações, confirmação de pagamento e trilho de auditoria.

## 8. Stock e armazém

**Rota observada:** painel de inventário em `/dashboard/[module]`.

Responsabilidades:
- Entradas, saídas, transferências e ajustes.
- Receção de mercadorias e atualização de existências.
- Consulta de disponibilidade para vendas e projetos.

Critérios: movimentos imutáveis ou corrigidos por movimentos compensatórios, transações atómicas, prevenção de stock negativo conforme política, custo médio/valorização documentados e reconciliação periódica.

## 9. Financeiro, contabilidade e faturação

**Rotas observadas:** painéis de finanças, contabilidade e faturação em `/dashboard/[module]`.

Responsabilidades:
- Contas a pagar e receber.
- Movimentos financeiros e reconciliação.
- Plano de contas e relatórios.
- Emissão e acompanhamento de documentos comerciais/fiscais.

Critérios: moeda, taxas, períodos, estados de pagamento, sequência documental, auditoria e reconciliação. Qualquer alegação de certificação ou conformidade AGT exige validação legal e técnica específica; não assumir certificação pela existência de um ecrã.

## 10. Recursos humanos

**Rota observada:** painel de trabalhadores em `/dashboard/[module]`.

Responsabilidades:
- Fichas de trabalhadores.
- Presenças, ausências e processamento relacionado.
- Perfis e permissões de acesso.

Critérios: acesso restrito, confidencialidade, histórico de alterações e validação da legislação laboral e fiscal aplicável.

## 11. Projetos e obras

**Rota observada:** `/dashboard/projects`.

Responsabilidades:
- Projetos, tarefas, responsáveis e prazos.
- Planeamento de materiais, compras, equipas e custos.
- Acompanhamento de execução e progresso.
- Ligação a vendas, stock, finanças e trabalhadores.

Critérios: orçamento aprovado, baseline, alterações registadas, custos reais ligados a documentos/movimentos, evidências de execução e relatórios de desvios.

## 12. Marketing, testemunhos e conteúdos

**Rotas observadas:** `/dashboard/marketing`, `/dashboard/testimonials`.

Responsabilidades:
- Conteúdos comerciais e campanhas.
- Testemunhos e materiais promocionais.
- Gestão de conteúdos apresentados no website.

Critérios: autorização para publicar imagens/testemunhos, revisão de conteúdo e registo de publicação.

## 13. Configurações e administração

**Rotas observadas:** `/dashboard/settings`, `/dashboard/users`.

Responsabilidades:
- Preferências da empresa e do sistema.
- Utilizadores, papéis e parâmetros operacionais.
- Configuração de integrações.

Critérios: alterações restritas, validação server-side, registo de auditoria e segredos apenas no gestor de segredos.

## Dependências transversais

- Identidade e autorização.
- Empresa/tenant e isolamento de dados.
- PostgreSQL, migrações e integridade referencial.
- Registo de auditoria e observabilidade.
- Validação de dados, erros e notificações.
- Testes de integração e ponta a ponta.
