# Revisão de segurança — ERP D.PEDRO SOLUÇÕES

**Estado:** revisão inicial baseada nos ficheiros consultados; não substitui pentest nem auditoria independente.

## 1. Achados prioritários

### SEC-01 — Autorização baseada apenas no cookie no middleware

**Evidência:** `middleware.ts` verifica a presença do cookie Better Auth para proteger `/dashboard`. O middleware não comprova, por si só, papel, estado ativo, empresa ou autorização para a ação solicitada.

**Risco:** um utilizador autenticado pode alcançar rotas que não deveria usar, se as ações/consultas não repetirem as verificações no servidor.

**Ação:** criar funções server-side centrais para obter sessão e perfil; validar utilizador ativo, papel, tenant, permissões e propriedade do recurso em cada Server Action/API/consulta. Adicionar testes de acesso permitido e negado.

### SEC-02 — Utilizador PostgreSQL proposto com BYPASSRLS

**Evidência:** o README inclui uma receita de criação de role runtime com atributo `BYPASSRLS`.

**Risco:** esse papel contorna Row Level Security. Uma falha de filtragem por empresa numa consulta server-side pode expor ou alterar dados de outros tenants.

**Ação:** não ativar esta configuração sem revisão formal. Preferir papel sem `BYPASSRLS`, políticas RLS tenant-safe e contexto de sessão seguro. Se houver exceção arquitetural, documentar ameaça, compensações, testes e aprovação explícita. Nunca expor a ligação no cliente.

### SEC-03 — Estado das políticas RLS

**Evidência:** README indica RLS ativo em tabelas, mas também assinala que as políticas tenant-safe precisam de revisão antes de expor a Data API.

**Risco:** RLS ativado sem políticas corretas pode bloquear operações legítimas ou permitir acessos indevidos por políticas permissivas.

**Ação:** inventariar políticas por tabela/operação, validar tenant, testar anon/authenticated/service roles e incluir testes de regressão para isolamento.

### SEC-04 — Segredos e bindings de produção

**Evidência:** a aplicação depende de Hyperdrive, segredo Better Auth, token temporário de configuração inicial e credenciais SMTP.

**Risco:** deploy incompleto, indisponibilidade ou exposição de credenciais se forem guardadas em ficheiros/versionadas.

**Ação:** guardar segredos no gestor de segredos; validar permissões mínimas; nunca copiar valores para issues, logs ou documentação; remover token inicial após ativação do proprietário; rodar segredos se houver suspeita de exposição.

### SEC-05 — Recuperação de palavra-passe por SMTP

**Evidência:** envio depende de variáveis SMTP e lança erro se não estiverem configuradas.

**Risco:** fluxo de recuperação pode falhar em produção ou permitir abuso se não houver limitação e respostas seguras.

**Ação:** testar envio, expiração e uso único do token; limitar pedidos; não revelar se um e-mail está registado; monitorizar falhas sem registar tokens.

## 2. Controlos mínimos obrigatórios

- Sessão validada no servidor em cada endpoint/ação privada.
- RBAC com matriz de permissões documentada.
- Isolamento por empresa aplicado em queries e políticas RLS.
- Validação Zod no servidor e normalização de entradas.
- Proteção contra CSRF/abuso conforme os mecanismos de autenticação e rotas.
- Rate limiting em login, registo, recuperação e formulários públicos.
- Registos de auditoria para operações financeiras, stock, utilizadores e permissões.
- Segredos protegidos e rotação documentada.
- Dependências verificadas e CI obrigatória.
- Backups e recuperação testados.
- Logs sem credenciais, tokens ou dados pessoais desnecessários.

## 3. Testes negativos obrigatórios

1. Utilizador sem sessão não consulta dashboard nem APIs privadas.
2. Utilizador staff não executa operações exclusivas de owner/admin.
3. Utilizador de uma empresa não lê nem altera registos de outra empresa.
4. Utilizador inativo não executa operações.
5. Pedido público não consegue definir papel, empresa privilegiada ou estado de aprovação.
6. Produto sem preço aprovado não pode ser vendido por preço interno não validado.
7. Movimentos concorrentes não provocam stock incorreto.
8. Erros não devolvem SQL, stack trace, segredos ou detalhes internos.

## 4. Critério de aprovação

Não considerar o ERP pronto para produção enquanto SEC-01 a SEC-05 não estiverem resolvidos, testados e revistos. A presente revisão é documental; não foi executado pentest nem validação de ambiente.
