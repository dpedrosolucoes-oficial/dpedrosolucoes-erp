# D.PEDRO SOLUÇÕES — ERP

Plataforma integrada de gestão empresarial da **D.PEDRO SOLUÇÕES — Comércio e Prestação de Serviços, Lda.**, orientada inicialmente para Angola.

> **Estado real:** código Next.js 15/React 19 existente; base Supabase criada e com 31 migrações registadas; Worker Cloudflare criado, mas ainda sem binding Hyperdrive nem publicação funcional da aplicação. O ERP não deve ser considerado operacional ou pronto para produção.

## Estado atual e passos principais para publicar

**Objetivo:** publicar o website e o ERP reais da D.PEDRO SOLUÇÕES num endereço Cloudflare Workers, mantendo o PostgreSQL Supabase como base de dados. Não apagar o repositório, os módulos, os dados empresariais nem as migrações existentes.

### O que já está no código
- Dashboard com módulos separados e rotas próprias.
- Painel gráfico exclusivo para perfis `owner` e `admin`, com indicadores e atividades consultadas diretamente das tabelas de vendas, orçamentos, compras, finanças, movimentos de stock e projetos.
- Gráfico diário dos últimos 14 dias, indicadores acumulados e lista de registos recentes; não cria dados fictícios.
- Acesso ao painel de utilizadores/perfis e configuração inicial do proprietário.
- Catálogo público, pedidos de orçamento/encomenda, ecrã de e-commerce e módulos de gestão.

### Dados reais disponíveis para o gráfico
Na consulta à base de dados (17/12/2026), o histórico dos últimos 14 dias mostrou 54 registos de produtos e 8 serviços em 16/12, mais 1 produto em 17/12. Vendas, pedidos de orçamento, compras, movimentos financeiros, movimentos de stock e projetos ainda estavam a zero. O painel gráfico inclui agora produtos e serviços para refletir essas atividades reais; não simula vendas nem outras operações. A base tinha 55 produtos e 8 serviços; a lista adicional de 1.021 linhas de fornecedores ainda aguarda importação.

### Ligar Supabase ao Cloudflare Hyperdrive (passo privado de credenciais)

O projeto Supabase ativo usa o host direto `db.kxazeesoxiffmmvdgxke.supabase.co`, base `postgres`, porta `5432`, região `eu-west-1`. Para Workers, a Cloudflare recomenda a ligação direta do Supabase (não o pooler); o Hyperdrive mantém o seu próprio pool. A cache do Hyperdrive fica desativada para evitar leituras desatualizadas de stock, saldos e preços.

1. No Supabase, abra SQL Editor e crie um utilizador de runtime dedicado. Gere uma palavra-passe longa e única localmente; não a coloque no GitHub nem a envie por chat:
   ```sql
   create role dpedro_erp_runtime login password 'SUBSTITUIR_POR_UMA_SENHA_FORTE'
     nosuperuser nocreatedb nocreaterole noinherit bypassrls;
   grant connect on database postgres to dpedro_erp_runtime;
   grant usage on schema public to dpedro_erp_runtime;
   grant select, insert, update, delete on all tables in schema public to dpedro_erp_runtime;
   grant usage, select, update on all sequences in schema public to dpedro_erp_runtime;
   alter default privileges for role postgres in schema public
     grant select, insert, update, delete on tables to dpedro_erp_runtime;
   alter default privileges for role postgres in schema public
     grant usage, select, update on sequences to dpedro_erp_runtime;
   ```
   Este utilizador não é superuser e não pode criar bases de dados nem papéis. Tem `BYPASSRLS` porque a aplicação usa consultas SQL server-side e valida a empresa/perfil nas suas ações; por isso, as rotas e ações privadas têm de continuar a validar sessão, papel e `company_id`. Nunca expor esta ligação no browser.
2. No Cloudflare Dashboard, abra **Hyperdrive → Create configuration** e crie `dpedrosolucoes-erp-db` com ligação direta:
   `postgres://dpedro_erp_runtime:SENHA@db.kxazeesoxiffmmvdgxke.supabase.co:5432/postgres`.
   Desative a cache e limite as ligações de origem a 10. O Cloudflare testa a ligação ao criar a configuração.
3. Copie o ID da configuração Hyperdrive e guarde-o como variável de repositório GitHub `HYPERDRIVE_ID` (Settings → Secrets and variables → Actions → Variables).
4. Crie um token Cloudflare com a permissão **Edit Cloudflare Workers** e guarde-o como secret GitHub `CLOUDFLARE_API_TOKEN`. Não o coloque em ficheiros.
5. Em Cloudflare → Workers & Pages → `dpedrosolucoes-erp` → Settings → Variables and Secrets, defina os secrets `BETTER_AUTH_SECRET` (mínimo 32 caracteres) e `ERP_INITIAL_ADMIN_SETUP_TOKEN` (mínimo 32 caracteres, temporário). Depois de ativar o primeiro proprietário em `/setup/owner`, remova `ERP_INITIAL_ADMIN_SETUP_TOKEN`. A configuração já declara também os endereços `BETTER_AUTH_URL` e `NEXT_PUBLIC_SITE_URL` no domínio workers.dev.
6. O workflow `deploy-cloudflare.yml` já está ativo e é disparado após a preparação. Neste momento, a publicação está a ser corretamente ignorada porque `CLOUDFLARE_API_TOKEN` e `HYPERDRIVE_ID` ainda não existem nas definições GitHub. Depois de os configurar e definir os secrets Better Auth no Worker, execute **Actions → Deploy D.PEDRO SOLUÇÕES to Cloudflare Workers → Run workflow**.

**Recuperação de palavra-passe:** a função de envio usa SMTP. Antes de anunciar recuperação por e-mail, configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` e `SMTP_FROM` em Cloudflare → Variables and Secrets e teste o envio. Use credenciais/app password do fornecedor de e-mail; nunca a palavra-passe normal da conta Gmail.

### Publicação real — sequência obrigatória
0. **Preparação automatizada:** o workflow `.github/workflows/prepare-cloudflare.yml` prepara o adaptador Cloudflare/vinext de forma não destrutiva, executa lint, TypeScript e build Cloudflare, e grava os ficheiros de configuração gerados no mesmo repositório se o build passar. O Vite/vinext é o comando principal de desenvolvimento e build; o pacote `next` mantém-se apenas para compatibilidade com as APIs e estrutura App Router existentes. A publicação não é executada por esse workflow.
1. **Compatibilidade:** o CI `49942557271` passou em `npm run lint`, `npm run typecheck`, `npm run build` (Vite/vinext) e `npx vinext check`. O workflow Cloudflare `49942712706` também passou lint, TypeScript e `build:vinext` já com os bindings declarados. O CI de documentação mais recente está a terminar; repetir as verificações após qualquer alteração de código.
2. **Preparar Cloudflare Workers:** concluído no repositório existente. `vinext init` gerou `vite.config.ts`, `cloudflare.config.ts`, scripts Vite/build/deploy e dependências; o workflow automatizado confirmou o build. Não foi criado outro repositório.
3. **Ligar a base de dados:** o código `src/lib/db.ts` e Better Auth já leem o binding Hyperdrive, e `cloudflare.config.ts` declara-o quando existe `HYPERDRIVE_ID`. Falta criar a configuração Hyperdrive no Cloudflare e guardar o ID como variável GitHub. Não colocar a password do PostgreSQL no código nem no GitHub.
4. **Configurar segredos no ambiente Cloudflare:** `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_SITE_URL`, `ERP_INITIAL_ADMIN_SETUP_TOKEN` (temporário para ativar o primeiro proprietário) e credenciais SMTP. O token inicial deve ser removido logo após a ativação. Segredos nunca entram no README, commits ou ficheiros públicos.
5. **Publicar:** executar o build Cloudflare e publicar o Worker `dpedrosolucoes-erp` com o CLI compatível com a configuração gerada. Só publicar depois de Hyperdrive, autenticação e segredos estarem ligados. A primeira URL pública será o endereço `workers.dev`; depois associar um domínio próprio válido.
6. **Ativar o proprietário:** criar a conta Better Auth com o e-mail oficial da empresa, iniciar sessão e concluir `/setup/owner` com o token temporário. Depois remover o token. Não criar contas ou passwords fictícias.
7. **Importar o catálogo:** entrar em `/dashboard/supplier-documents` e importar o CSV de 1.021 produtos; confirmar fornecedores, SKUs, moedas, preços de origem, taxas aprovadas e custos logísticos antes de ativar preços de venda.
8. **Testar ponta a ponta:** página inicial, catálogo, pedido de orçamento, encomenda online/loja física, autenticação, recuperação de palavra-passe, perfis, permissões por empresa, produtos, stock, compras, vendas, finanças, projetos, relatórios e gráficos. Fazer o teste com registos de teste identificados, sem os misturar com operações reais.
9. **Substituir a pré-visualização antiga:** o Worker atualmente publicado em `workers.dev` serve uma demonstração HTML que guarda dados em `localStorage` e não envia pedidos à empresa. Não usar para dados reais nem anunciar como ERP. Depois da aplicação Next.js estar pronta, substituir essa demonstração pelo build real e validar a URL pública.

### Endereço público
- Worker/preview atualmente existente: [dpedrosolucoes-erp no Cloudflare Workers](https://dpedrosolucoes-erp.dpedrosolucoes-oficial.workers.dev).
- **Aviso:** o endereço acima ainda aponta para a demonstração antiga, não para o ERP ligado ao Supabase. Não introduzir dados reais até a substituição e os testes de produção estarem concluídos.
- O endereço final de produção só será confirmado depois do deploy do build real e de um teste HTTP da página inicial e das rotas principais.


## Tecnologias e infraestrutura atual

- Next.js 15, React 19 e TypeScript.
- PostgreSQL através de `pg`.
- Better Auth para autenticação e sessões.
- Supabase PostgreSQL — projeto `dpedrosolucoes-erp`, região `sa-east-1`.
- Cloudflare Workers — serviço `dpedrosolucoes-erp` (destino de execução em preparação).
- Nodemailer/SMTP para recuperação de palavra-passe.
- Tailwind CSS 4, Zod e GitHub Actions.

O repositório oficial é [dpedrosolucoes-oficial/dpedrosolucoes-erp](https://github.com/dpedrosolucoes-oficial/dpedrosolucoes-erp), branch `main`. Preservar a aplicação e os módulos existentes; não criar um segundo ERP.

## Desenvolvimento local

1. Instale Node.js 22 e npm.
2. Copie `.env.example` para `.env.local`.
3. Configure apenas credenciais de desenvolvimento num ambiente local seguro.
4. Execute:

```bash
npm install
npm run lint
npm run typecheck
npm run build
npm run dev
```

## Estado da base de dados

O projeto Supabase contém atualmente 52 tabelas no schema `public`, com RLS ativado. A empresa D.PEDRO SOLUÇÕES está registada, mas a conta proprietária ainda necessita de associação e validação. RLS ativado não significa que todas as políticas estejam concluídas: rever o isolamento por empresa antes de expor a Data API. RLS ativado não significa que as políticas de acesso já estejam concluídas: rever e implementar políticas tenant-safe antes de expor a Data API.

Migrações registadas no Supabase:

- `001_business_schema`
- `002_operational_modules`
- `003_hr_billing_accounting`
- `004_restrict_rls_auto_enable`
- `005_billing_payments_and_accounting_plan`
- `007_contact_messages`
- `008_quotation_requests`
- `009_public_quotation_tenant`
- `010_hr_operational_extensions`
- `011_marketing_media`
- `012_projects_and_tasks`
- `013_supplier_relationship_pipeline`
- `014_supplier_offer_comparison`
- `015_import_logistics_tracking`
- `016_goods_receiving_and_stock_posting`
- `016_goods_receipts_quality_control`
- `017_import_landed_cost_approval`
- `018_project_management_complete`
- `019_supplier_catalogs_and_25_percent_pricing`
- `020_service_items_in_sales_and_invoicing`
- `021_fixed_25_percent_markup_policy`
- `022_automatic_product_sale_price_25_trigger`
- `023_unique_company_product_sku`
- `024_aoa_pricing_exchange_media_settings`
- `025_ecommerce_order_and_fulfillment_modes`
- `026_software_packages_and_acquisition_pricing`
- `027_bna_reference_exchange_rates`
- `028_policy_and_function_hardening`
- `029_split_tenant_manager_write_policies`
- `030_better_auth_core_schema`

A numeração 006 está ausente no ledger atual; não renumerar migrações já aplicadas. Consultar o histórico real do Supabase antes de executar qualquer SQL. Não reaplicar migrações cegamente.

## Publicação Cloudflare — pendente

O Worker `dpedrosolucoes-erp` existe, mas a verificação de infraestrutura identificou ausência de bindings e de configuração Hyperdrive. O código atualmente publicado é uma demonstração HTML/localStorage, separada da aplicação Next.js; não é o website/ERP real. O código atual ainda lê `process.env.DATABASE_URL`; antes de publicar no Workers, adaptar e testar o acesso PostgreSQL para o binding Hyperdrive e validar a compatibilidade do Next.js com o adaptador escolhido.

Não executar deploy de um Worker genérico como se fosse a aplicação Next.js. A publicação só fica concluída depois de: compatibilidade validada, binding Hyperdrive ligado ao PostgreSQL, segredos configurados no ambiente Cloudflare, autenticação Better Auth e migrações preparadas, build/deploy concluído e testes reais de ponta a ponta.

## Variáveis privadas

- `DATABASE_URL`: ligação PostgreSQL para desenvolvimento/ambientes Node compatíveis.
- `BETTER_AUTH_SECRET`: segredo aleatório com pelo menos 32 caracteres.
- `BETTER_AUTH_URL` e `NEXT_PUBLIC_SITE_URL`: URLs da aplicação.
- `PUBLIC_CATALOG_COMPANY_ID`: UUID da empresa que recebe pedidos do catálogo público.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`: envio de e-mail.

Nunca colocar passwords, tokens, chaves ou ficheiros `.env` no GitHub ou nesta documentação. Em Cloudflare Workers, guardar segredos através das configurações de secrets e usar o binding Hyperdrive; não expor credenciais no navegador.

## Segurança e limites funcionais

- Cada operação empresarial deve validar sessão, perfil, empresa (`company_id`) e função autorizada.
- Não criar políticas RLS permissivas para desbloquear a aplicação.
- Não criar a empresa/administrador inicial sem identificar de forma segura o utilizador proprietário.
- Documentos de faturação internos não são, por si só, documentos fiscais certificados em Angola.
- Processamento salarial, retenções e obrigações fiscais exigem validação profissional e legal local.

## Módulos existentes no código

Clientes, fornecedores, produtos, inventário, vendas e cotações, compras, projetos e tarefas, acompanhamento comercial de fornecedores, finanças, relatórios, Recursos Humanos, faturação interna, contabilidade e biblioteca de vídeos publicitários. A presença de uma página ou tabela não equivale a validação funcional completa.



## Catálogos de fornecedores, PDFs e regra comercial

- `/dashboard/supplier-documents`: arquivo de documentos recebidos por Gmail, com fornecedor, tipo de PDF, data, moeda, Incoterm, notas e ligação para localizar o anexo original no Gmail.
- A página de Catálogos e PDFs também recebe o CSV de produtos extraídos; o importador valida fornecedores, atualiza referências existentes, adiciona novos SKUs e aplica o acréscimo fixo de 25% e calcula preço de venda AOA com a taxa aprovada por moeda.
- `/dashboard/products`: catálogo interno de produtos e serviços, com fornecedor, referência do documento, moeda original, custo, acréscimo e preço de venda.
- O acréscimo comercial padrão é **25% sobre o custo registado**: preço de venda = custo × 1,25. A ação de criação de produto calcula o preço; a tabela services calcula o preço de serviço automaticamente quando o custo real for preenchido.
- Produtos importados com preço FOB, catálogo ou custos ainda sem logística ficam assinalados como preço de referência. O ERP preserva custo/moeda de origem e calcula o preço comercial em AOA com taxa aprovada. A taxa não substitui custo posto em Luanda: frete, seguro, direitos aduaneiros e IVA continuam a exigir apuramento.
- A tabela supplier_documents regista metadados e referências dos PDFs. Os anexos originais continuam no Gmail; o upload dos binários para um bucket privado ainda não foi configurado.
- Primeira carga comercial no Supabase: 9 fornecedores, 17 referências documentais, 54 produtos e 8 serviços. Os 54 produtos iniciais têm margem de 25% validada. Foi extraído um CSV de importação com 1.021 linhas com preço de seis listas/cotações: Acail (681), Sogeplast (179), XCH (52), SERE Furniture (91), Silverado (12) e Pattern (6). O CSV está pronto para importação pela página de Catálogos e PDFs; a carga integral ainda depende de um perfil administrativo ativo.
- A carga inicial está associada à empresa D.PEDRO SOLUÇÕES. As fichas técnicas de inversores Pattern ficam marcadas para confirmação de correspondência exata do modelo antes de encomendar.

## Vídeos e publicidade

O website apresenta vídeos publicados na secção de publicidade. A gestão é feita em `/dashboard/marketing`, com controlo por empresa e perfil. A migração `011_marketing_media` cria a tabela com RLS ativado e sem políticas públicas; a leitura pública é feita apenas no servidor para conteúdos publicados. Nesta fase são aceites URLs HTTPS do YouTube, Vimeo ou MP4; upload direto de ficheiros e armazenamento Cloudflare R2 ainda não estão configurados.


## Website institucional e navegação

- `/empresa`: apresentação institucional, posicionamento e áreas de atuação.
- `/servicos`: páginas de soluções em tecnologia, segurança, energia e decoração de interiores.
- `/catalogo`: catálogo público e fluxo de pedido de cotação.
- `/contactos`: formulário de contacto e perguntas frequentes.
- `/dashboard/settings`: consulta do perfil empresarial associado e lista de preparação para produção.

Os novos percursos utilizam os caminhos de imagem definidos em `public/images/README.md`. Os ficheiros fotográficos não foram inventados nem substituídos por imagens de instalações não verificadas; devem ser fornecidos ou aprovados pela empresa antes da publicação.


## CRM e oportunidades comerciais

- `/dashboard/crm`: área CRM para consultar pedidos de cotação recebidos pelo website e a carteira de clientes.
- Pesquisa por referência, nome, empresa, email, telefone e NIF.
- Indicadores de pedidos recebidos, pendentes, em análise e com cotação enviada.
- Ações de contacto por WhatsApp ou email abrem a aplicação correspondente; não enviam mensagens automaticamente.
- Alteração de estado dos pedidos usa a ação existente, com validação de perfil, associação à empresa e registo de auditoria.
- A consulta é sempre limitada ao `company_id` do utilizador autenticado.


## Propostas e comparação de fornecedores

- `/dashboard/supplier-offers`: registo de propostas recebidas de fornecedores e comparação comercial.
- Guarda moeda, preço unitário, quantidade, Incoterm, custo de transporte, prazo, MOQ, validade e notas de pagamento/garantia/certificação.
- Calcula um valor indicativo de mercadoria + transporte na moeda da proposta; não converte moedas nem presume impostos, despacho, seguro ou custos locais.
- A associação a fornecedor, produto e registos é validada no servidor e limitada à empresa autenticada.
- Nova tabela `public.supplier_offers`, RLS ativo e sem políticas públicas; acesso feito pelo servidor autenticado.
- A página está ligada ao módulo Compras e ao menu principal.


## Logística internacional e importação

- `/dashboard/import-logistics`: expedições associadas a encomendas de compra.
- Acompanhamento de modalidade (marítimo, aéreo, rodoviário ou expresso), país/local de origem, destino, transportadora, tracking, partida e chegada prevista/real.
- Estados operacionais: planeado, reservado, em trânsito, alfândega, desalfandegado, entregue, atrasado e cancelado.
- Registo de frete, seguro, custos aduaneiros e manuseamento local, mantendo a moeda indicada; sem conversão cambial automática.
- Tabelas `public.import_shipments` e `public.import_shipment_documents`, ambas com RLS ativo e sem políticas públicas.
- Alterações e criação de expedições são limitadas à empresa do utilizador e registadas em auditoria.
- Os metadados de documentos têm tabela preparada; o carregamento de ficheiros para armazenamento ainda requer configuração e interface própria.


## Receção de mercadorias e atualização de stock

- `/dashboard/goods-receipts`: registo e histórico de guias de receção.
- Cada receção fica associada a uma linha de encomenda de compra; o sistema valida o saldo pendente sob bloqueio transacional.
- A receção parcial atualiza a quantidade recebida e o estado da encomenda.
- Mercadoria conforme cria movimento de entrada em `stock_movements`; mercadoria danificada ou em quarentena fica registada sem aumentar stock disponível.
- Tabelas `goods_receipts` e `goods_receipt_items`, com RLS ativo e sem políticas públicas.
- A função transacional `register_goods_receipt` evita ultrapassar a quantidade encomendada e mantém a atualização da receção, da linha de compra e do movimento de stock na mesma transação.
- A interface permite selecionar armazém, data, guia do fornecedor, responsável e observações de divergência.


## Arquivo de documentos de importação

- `/dashboard/import-documents`: arquivo por expedição para faturas comerciais, packing lists, conhecimentos de embarque/aéreos, certificados de origem, seguros e declarações aduaneiras.
- Registo de metadados, caminho relativo no armazenamento privado, notas e utilizador responsável; operações limitadas à empresa e registadas em auditoria.
- A tabela `public.import_shipment_documents` já existe com RLS ativo e sem políticas públicas.
- **Limitação atual:** esta página associa referências e caminhos de ficheiros existentes; não executa ainda upload binário. A ativação do carregamento e de links temporários depende de configurar um bucket privado e as respetivas permissões.


## Receção de mercadorias e controlo de qualidade

- `/dashboard/goods-receipts`: página de receção ligada às linhas pendentes de encomendas de compra.
- Regista guia de receção, quantidade, data, armazém, referência da guia do fornecedor, responsável, condição (conforme, danificada ou quarentena) e observações.
- Usa a função transacional `public.register_goods_receipt` e as tabelas existentes `goods_receipts` e `goods_receipt_items`; não cria um segundo fluxo paralelo de receção.
- A página consulta as linhas pendentes e o histórico por empresa; o stock é atualizado pela rotina de receção existente.
- A migração 016 reforça índices e RLS na tabela de receções. A separação de custos de importação por SKU e custo landed continua como etapa posterior.


## Custo posto em Luanda e valorização de inventário

O módulo `/dashboard/landed-costs` distribui frete, seguro, alfândega e manuseamento proporcionalmente ao valor das linhas da encomenda. A aprovação exige taxas cambiais introduzidas manualmente em AOA por unidade da moeda de compra e da expedição, e que todas as linhas da encomenda estejam totalmente recebidas. O sistema guarda o rateio e as taxas em `import_landed_cost_reviews` e `import_landed_cost_allocations`, regista auditoria e atualiza o custo médio ponderado dos produtos com quantidades recebidas em boas condições. Cada expedição só pode ser aprovada uma vez. Validar taxas com documentação bancária/aduaneira antes da aprovação.


## Preços em AOA, câmbio e loja online — migrações 024–029

- A migração `024_aoa_pricing_exchange_media_settings` cria `company_exchange_rates`, com taxa, fonte, data de vigência, aprovador e estado.
- Foram registadas as referências BNA consultadas para 16/12/2026: USD/AOA 913 e EUR/AOA 977. São referências históricas de base; o administrador deve confirmar e atualizar as taxas usadas pela empresa.
- Os custos originais e a moeda do fornecedor permanecem preservados. `sale_price_aoa` calcula custo × 1,25 × taxa aprovada. Moedas sem taxa aprovada não recebem preço AOA e ficam sob orçamento.
- O administrador/proprietário gere taxas e dados públicos da empresa em `/dashboard/settings`. A morada fica vazia até ser definida pelo administrador.
- Produtos e serviços passam a suportar imagem e vídeo demonstrativo por URL, além de fabricante e origem nos produtos. Testemunhos só são públicos após confirmação de autorização e publicação.
- A loja `/catalogo` apresenta preços AOA, imagens/vídeos quando fornecidos, e permite selecionar produtos/serviços para solicitar orçamento. O pedido pode indicar atendimento online, presencial ou entrega.
- WhatsApp de contacto: +244 946 299 834. E-mail comercial: dpedrosolucoes.oficial@gmail.com.
- Ainda não há upload direto de fotografias/vídeos configurado. As imagens reais devem ser carregadas e associadas ao SKU/nome do produto; não serão inventadas fotografias de marcas ou clientes.
- A taxa cambial de referência não inclui encargos bancários, frete, seguro, alfândega, impostos ou custo de entrega. Não publicar como preço final garantido sem confirmação comercial.

- A migração `025_ecommerce_order_and_fulfillment_modes` distingue pedidos de orçamento e encomenda e guarda a preferência do cliente: online, loja física ou entrega.
- A migração `026_software_packages_and_acquisition_pricing` cria a gestão de pacotes de software, preços de aquisição, moeda, fontes e preço de revenda em AOA com margem de 25%.
- A migração `027_bna_reference_exchange_rates` regista taxas de referência BNA consultadas em 16/12/2026 para GBP, ZAR, BRL, CNY, AED, CAD e CHF, além das taxas USD/EUR já registadas. São referências históricas e devem ser atualizadas pelo administrador antes de cada compra.
- A migração `028_policy_and_function_hardening` define search_path nas funções de preços, reduz políticas RLS sobrepostas e remove um índice único redundante.
- A migração `029_split_tenant_manager_write_policies` separa permissões de leitura e escrita por função nos módulos de projetos, serviços e documentos de fornecedores.
- O produto `KANAWA-SOFT-001` foi adicionado ao catálogo como software sob orçamento. O domínio informado não esteve acessível para verificar nomes dos pacotes nem preços de aquisição. Não foram publicados valores fictícios.
- A tela `/dashboard/software` permite registar cada pacote, preço de aquisição, fonte oficial e taxa de câmbio; só preços documentalmente verificados podem aparecer publicamente.
- A área `/dashboard/ecommerce` é uma tela própria para acompanhar pedidos, estado, artigos e contacto do cliente.


## Perfis administrativos e segurança de acesso

- A migração de bootstrap de proprietário foi aplicada na base de dados e está versionada em `db/migrations/031_secure_first_owner_bootstrap.sql`. O ledger do Supabase conserva o nome de execução `026_secure_first_owner_bootstrap` porque a aplicação direta ocorreu antes da normalização do nome do ficheiro.
- A rota `/setup/owner` permite reclamar a primeira conta de proprietário apenas com sessão autenticada no e-mail comercial da empresa e o secret de uso único `ERP_INITIAL_ADMIN_SETUP_TOKEN` (mínimo 32 caracteres), configurado no ambiente Cloudflare. A tabela `admin_bootstrap_claims` impede uma segunda utilização.
- Depois de ativar o proprietário, remover o secret do ambiente Cloudflare. Nunca guardar esse código no GitHub nem partilhá-lo em mensagens.
- A rota `/dashboard/users` permite associar contas Better Auth já registadas à empresa, atribuir perfis de administrador, gestor, finanças, comercial, armazém ou colaborador e ativar/desativar acessos. Só o proprietário pode atribuir ou gerir outros administradores; o perfil de proprietário não pode ser alterado nesta tela.
- O importador de catálogos cria descrições de produto rastreáveis a partir do nome, categoria, unidade, fornecedor e documento de origem. A importação integral do CSV de 1.021 linhas continua dependente do primeiro proprietário ativo.

- O catálogo CSV de fornecedores tem 1.021 linhas de produtos extraídas de seis listas de preços, com moedas e documentos de origem preservados. O importador gera uma descrição rastreável para cada artigo, mas a importação só pode ser executada por um perfil owner/admin/manager ativo.
- O CSV não deve ser importado como preço final garantido: itens marcados como estimativa exigem revisão de validade, impostos, frete e custo posto em Luanda.


## Painel gráfico do administrador

O componente `src/app/dashboard/admin-activity-panel.tsx` consulta os dados reais do tenant e é mostrado apenas a perfis `owner` e `admin`. O gráfico apresenta contagens diárias de vendas, orçamentos, compras, finanças, movimentos de stock, projetos, produtos e serviços nos últimos 14 dias. Os cartões mostram os totais reais de vendas, orçamentos, compras, finanças, stock, projetos, clientes e produtos ativos. A lista recente apresenta registos reais de clientes, produtos, serviços e operações. Se ainda não houver movimentos, a interface apresenta zero e explica que não há atividade — não cria números, vendas, clientes ou testemunhos artificiais.

O último CI completo anterior a este painel passou em lint, TypeScript, build e verificação preliminar `vinext check`. O novo painel e as alterações subsequentes precisam de CI verde antes do deploy. O workflow separado de preparação Cloudflare também precisa concluir o build `build:vinext` e guardar a configuração gerada.
