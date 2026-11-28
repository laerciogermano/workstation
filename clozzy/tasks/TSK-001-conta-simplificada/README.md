# Conta simplificada

| Campo | Valor |
|-------|--------|
| Pasta | `TSK-001-conta-simplificada` |
| TSK | [`TSK-001`](../../7.tasks.md) |
| Origem | EP01 · F01–F05 |
| Filhas | [`002`](TSK-002-scaffold-api/README.md) · [`003`](TSK-003-migration-ep01/README.md) · [`004`](TSK-004-auth-jwt/README.md) · [`005`](TSK-005-storage-minio/README.md) · [`006`](TSK-006-sessions-f01/README.md) · [`007`](TSK-007-accounts-f02-f05/README.md) · [`008`](TSK-008-media-avatar-f03/README.md) · [`009`](TSK-009-bdd-e2e-ep01/README.md) · [`010`](TSK-010-ui-componentes/README.md) · [`011`](TSK-011-web-sessao-f01/README.md) · [`012`](TSK-012-web-hub-f02/README.md) · [`013`](TSK-013-web-avatar-f03/README.md) · [`014`](TSK-014-web-cracha-f04/README.md) · [`015`](TSK-015-web-ciclo-vida-f05/README.md) · [`016`](TSK-016-e2e-integracao-ci/README.md) |
| Plano | [`implementation-plan/EP-01-conta-simplificada.md`](../../implementation-plan/EP-01-conta-simplificada.md) |

## Entradas

- [`docs/backend/`](../../docs/backend/README.md) (tech · modelagem · endpoints · componentes · sequências)
- [`docs/frontend/`](../../docs/frontend/README.md) · [`docs/components.md`](../../docs/components.md)
- Wireframe [`#ep01`](../../docs/wireframes/completo.html)

## Execução

- Filhas na ordem do Gantt; clone do repo **dentro** de cada folha; branch = nome da pasta
- TDD: unitário nas folhas SC/módulo; BDD e2e em TSK-009 (API) e TSK-016 (web + API)

## Saídas

- API `/v1` F01–F05 operacional (PG + MinIO lab)
- Web F01–F05 integrada
- Critérios de pronto do plano

## Documentação

- Plano · Gantt · backend docs (links acima)
