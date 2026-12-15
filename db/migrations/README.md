# Migrações PostgreSQL — D.PEDRO SOLUÇÕES ERP

Estas migrações são independentes do fornecedor de alojamento. Podem ser aplicadas numa instância PostgreSQL compatível, incluindo PostgreSQL no Railway.

## Pré-requisitos

1. Confirmar que DATABASE_URL aponta para a base de dados de destino correta.
2. Executar primeiro o esquema Better Auth com npm run auth:migrate.
3. Fazer uma cópia de segurança antes de aplicar alterações numa base de dados com dados reais.
4. Rever o estado atual do schema e confirmar quais migrações já foram executadas.
5. Executar os ficheiros SQL com uma ferramenta PostgreSQL ligada à base de dados.

## Ordem de execução

Aplicar os ficheiros desta pasta pela ordem abaixo:

| Ordem | Ficheiro | Conteúdo |
|---|---|---|
| 1 | 001_business_schema.sql | Empresas, perfis, clientes, fornecedores, produtos, armazéns, stock e cotações internas. |
| 2 | 002_operational_modules.sql | Encomendas de venda e compra, movimentos financeiros e auditoria. |
| 3 | 003_hr_billing_accounting.sql | Colaboradores, documentos de faturação, linhas e lançamentos contabilísticos. |
| 4 | 004_billing_payments_and_accounting_plan.sql | Recebimentos parciais/totais e plano de contas por empresa. |
| 5 | 005_hr_payroll_attendance.sql | Férias e ausências, assiduidade e processamento salarial interno. |
| 6 | 006_contact_messages.sql | Mensagens recebidas pelo formulário público de contactos. |

Depois destas migrações, aplicar as migrações adicionais de catálogo em database/migrations/, pela ordem 004_quotation_requests.sql e 005_public_quotation_tenant.sql. A segunda depende da tabela public.companies criada nesta pasta.

## Regras de segurança

- Não colocar DATABASE_URL no GitHub, em ficheiros públicos ou no código do navegador.
- Cada consulta operacional deve filtrar por company_id; cada ação deve validar sessão, perfil ativo e função autorizada.
- Não executar migrações numa base de produção sem backup e validação prévia.
- Não configurar migrações como comando automático de pré-deploy até existir controlo de versões das migrações e uma execução de teste comprovada.
- A aplicação cria documentos de faturação internos. A marcação de estado como emitido não certifica documento fiscal nem substitui integração com solução fiscal legalmente aprovada.

## Verificação depois da aplicação

Executar no SQL Editor ou cliente PostgreSQL:

```sql
select to_regclass('public.companies') as companies,
       to_regclass('public.employees') as employees,
       to_regclass('public.invoices') as invoices,
       to_regclass('public.invoice_payments') as invoice_payments,
       to_regclass('public.accounting_entries') as accounting_entries,
       to_regclass('public.accounting_accounts') as accounting_accounts,
       to_regclass('public.employee_leave_requests') as employee_leave_requests,
       to_regclass('public.attendance_records') as attendance_records,
       to_regclass('public.payroll_runs') as payroll_runs,
       to_regclass('public.payroll_items') as payroll_items,
       to_regclass('public.contact_messages') as contact_messages,
       to_regclass('public.quotation_requests') as quotation_requests;
```

Todas as colunas devem devolver o nome da respetiva tabela, e não NULL. Esta verificação deve ser adaptada se o ambiente ainda não tiver recebido todas as migrações.
