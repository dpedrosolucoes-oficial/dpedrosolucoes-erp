# Migrações da base de dados — D.PEDRO SOLUÇÕES ERP

Aplicar as migrações pela ordem indicada na base de dados Neon configurada em `DATABASE_URL`.

## Pré-requisitos

1. Confirmar que `DATABASE_URL` aponta para a base de dados de desenvolvimento correta.
2. Executar primeiro o esquema Better Auth com `npm run auth:migrate`.
3. Fazer uma cópia de segurança antes de aplicar alterações numa base de dados com dados reais.
4. Executar os ficheiros SQL com uma ferramenta PostgreSQL ligada à Neon (por exemplo, o SQL Editor da Neon).

## Ordem de execução

| Ordem | Ficheiro | Conteúdo |
|---|---|---|
| 1 | `001_business_schema.sql` | Empresas, perfis, clientes, fornecedores, produtos, armazéns, stock e cotações. |
| 2 | `002_operational_modules.sql` | Encomendas de venda e compra, movimentos financeiros e auditoria. |
| 3 | `003_hr_billing_accounting.sql` | Colaboradores, documentos de faturação, linhas e lançamentos contabilísticos. |
| 4 | `004_billing_payments_and_accounting_plan.sql` | Recebimentos parciais/totais e plano de contas por empresa. |
| 5 | `005_hr_payroll_attendance.sql` | Férias e ausências, assiduidade e processamento salarial interno. |

## Regras de segurança

- Não colocar a string `DATABASE_URL` no GitHub, em ficheiros públicos ou no código do navegador.
- Cada consulta operacional deve filtrar por `company_id`; cada ação deve validar sessão, perfil ativo e função autorizada.
- Não executar estas migrações numa base de produção sem backup e validação prévia.
- A aplicação cria documentos de faturação internos. A marcação de estado como emitido não certifica documento fiscal nem substitui integração com solução fiscal legalmente aprovada.
- O plano de contas, as retenções e os lançamentos devem ser validados por profissionais responsáveis antes de uso em demonstrações oficiais.

## Verificação depois da aplicação

Executar no SQL Editor:

```sql
select to_regclass('public.employees') as employees,
       to_regclass('public.invoices') as invoices,
       to_regclass('public.invoice_payments') as invoice_payments,
       to_regclass('public.accounting_entries') as accounting_entries,
       to_regclass('public.accounting_accounts') as accounting_accounts,
       to_regclass('public.employee_leave_requests') as employee_leave_requests,
       to_regclass('public.attendance_records') as attendance_records,
       to_regclass('public.payroll_runs') as payroll_runs,
       to_regclass('public.payroll_items') as payroll_items;
```

Todas as colunas devem devolver o nome da respetiva tabela, e não `NULL`.
