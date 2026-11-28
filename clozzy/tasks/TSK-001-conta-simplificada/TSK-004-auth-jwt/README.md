# Auth JWT + hash

| Campo | Valor |
|-------|--------|
| Pasta | `TSK-004-auth-jwt` |
| TSK | [`TSK-004`](../../../7.tasks.md) |
| Origem | auth |
| Pai | [`TSK-001`](../README.md) |

## Entradas

- Endpoints (Auth) · componentes `AuthModule` · TSK-003

## Execução

- `sha256(clientUuid)` · JWT (`sub`/`sid`, 30d) · `JwtAuthGuard`
- Guard: assinatura + exp + `revoked_at IS NULL` + `status=active`
- Unitários com doubles (sem PG real)

## Saídas

- Rotas protegidas → 401 sem/ inválido/revogado; hash nunca loga UUID claro

## Documentação

- [`endpoints`](../../../docs/backend/endpoints-conta-simplificada.md) · sequências Guard
