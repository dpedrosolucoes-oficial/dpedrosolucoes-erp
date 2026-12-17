# Migrações PostgreSQL — D.PEDRO SOLUÇÕES ERP

A base de dados de destino é o projeto Supabase `dpedrosolucoes-erp` (São Paulo). O ledger Supabase é a fonte de verdade para saber o que foi aplicado; a existência de um ficheiro no GitHub não prova execução.

## Estado verificado em 17-12-2026

- 30 migrações registadas no ledger, incluindo câmbio AOA, encomendas, pacotes de software e autenticação Better Auth.
- 52 tabelas no schema `public`.
- RLS ativado nas 52 tabelas.
- Empresa D.PEDRO SOLUÇÕES registada.
- 9 fornecedores, 17 referências de documentos, 54 produtos e 8 serviços registados.
- 0 perfis ativos associados à empresa. O acesso de administrador ainda não está provisionado.

### Ledger consultado

| Migração | Estado |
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
| 012_projects_and_tasks | Aplicada |
| 013_supplier_relationship_pipeline | Aplicada |
| 014_supplier_offer_comparison | Aplicada |
| 015_import_logistics_tracking | Aplicada |
| 016_goods_receiving_and_stock_posting | Aplicada |
| 016_goods_receipts_quality_control | Aplicada |
| 017_import_landed_cost_approval | Aplicada |
| complete_project_management_module | Aplicada |
| supplier_catalogs_and_25_percent_pricing | Aplicada |
| service_items_in_sales_and_invoicing | Aplicada |
| fixed_25_percent_markup_policy | Aplicada |
| automatic_product_sale_price_25_trigger | Aplicada |
| unique_company_product_sku | Aplicada |

A migração 006 não aparece no ledger. Existem duas migrações com prefixo 016 e as migrações aplicadas mais recentes ainda têm nomes de ledger que não correspondem ao número do ficheiro. Não renumerar migrações já aplicadas.

| 024_aoa_pricing_exchange_media_settings | Aplicada |
| 025_ecommerce_order_and_fulfillment_modes | Aplicada |
| 026_software_packages_and_acquisition_pricing | Aplicada |
| 027_bna_reference_exchange_rates | Aplicada |
| 028_policy_and_function_hardening | Aplicada |
| 029_split_tenant_manager_write_policies | Aplicada |

## Módulos e dados comerciais recentes

- `018_project_management_complete.sql`: amplia projetos e tarefas, cria marcos, equipas, materiais, medições e documentos e liga o projeto a vendas, compras, stock, finanças e faturação.
- `019_supplier_catalogs_and_25_percent_pricing.sql`: acrescenta moeda, fornecedor, origem e margem aos produtos; cria arquivo de PDFs e tabela de serviços.
- `020_service_items_in_sales_and_invoicing.sql`: permite que serviços com custo calculado sejam incluídos em cotações e faturas.
- O preço de venda é calculado com acréscimo fixo de 25% sobre o custo registado; a base de dados impede percentagens diferentes e um trigger recalcula automaticamente o preço de cada produto quando o custo muda. Os serviços sem custo continuam sem preço de venda até se apurar a mão de obra, deslocação, materiais e outros custos.
- Produtos com preço de catálogo/FOB estão marcados como referência. Frete, seguro, direitos aduaneiros, IVA e câmbio não são presumidos.
- Foram registadas taxas de referência BNA consultadas para 16/12/2026: USD 913, EUR 977, GBP 1.163,65, ZAR 51,61, BRL 158,07, CNY 136,06, AED 248,57, CAD 631,53 e CHF 1.047,62. A taxa deve ser confirmada pelo administrador no momento da compra.
- O produto KanawaSoft foi criado como item de software sob orçamento. A página pública kanawasoft.shop não estava acessível nesta verificação; pacotes e preços de aquisição permanecem por validar. /dashboard/software permite registar os pacotes e só publicar preços após confirmação documental.

| 030_better_auth_core_schema | Aplicada |

## Gestão de pacotes de software

A tabela software_packages guarda código, nome, descrição, preço de aquisição e moeda, preço de revenda em AOA, taxa de câmbio, fonte documental e estado de verificação. Apenas pacotes ativos e com preço documentalmente verificado são mostrados ao público. A margem está fixada em 25%. A tela /dashboard/software permite à administração manter os pacotes.

## Autenticação e acesso

A aplicação usa Better Auth com PostgreSQL. O ficheiro `src/lib/auth.ts` exige `DATABASE_URL` e `BETTER_AUTH_SECRET`; o hook de criação de utilizador cria um perfil inicial de função `staff`. As tabelas próprias do Better Auth ainda não foram confirmadas na base de dados consultada e não existe perfil ativo associado à empresa. Por isso, não declarar o login administrativo operacional até aplicar as migrações Better Auth no ambiente correto, criar/verificar a conta e provisionar o perfil de empresa/owner.

Não criar um utilizador, atribuir função owner ou enviar convite por email sem confirmação explícita e sem confirmar a identidade da conta.

## Arquivos de fornecedores

A tabela `supplier_documents` contém metadados, fornecedor, origem Gmail e estado de revisão. Os anexos originais continuam na caixa Gmail; o upload binário para um bucket privado do ERP ainda não foi configurado. Não apresentar o arquivo como cópia persistente dos PDFs.

## Procedimento seguro para novas migrações

1. Confirmar projeto e base de dados de destino.
2. Consultar o ledger e o schema atual.
3. Fazer backup antes de alterações com dados reais.
4. Rever SQL, chaves estrangeiras, índices, RLS e isolamento por `company_id`.
5. Aplicar uma migração de cada vez.
6. Confirmar o resultado no catálogo PostgreSQL e no ledger.
7. Registar no GitHub o ficheiro e a documentação correspondente.

Não executar migrações automaticamente em pré-deploy até existir uma execução de teste comprovada e controlo de versões.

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

Nunca colocar `DATABASE_URL`, passwords, tokens ou outros segredos em commits, issues ou mensagens.
