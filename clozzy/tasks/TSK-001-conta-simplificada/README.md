# Conta simplificada

| Campo | Valor |
|-------|--------|
| Pasta | `TSK-001-conta-simplificada` |
| TSK | [`TSK-001`](../../7.tasks.md) |
| Origem | EP01 · F01–F05 |
| Filhas | [`002`](TSK-002-scaffold-api/README.md) · [`003`](TSK-003-migration-ep01/README.md) · [`004`](TSK-004-auth-jwt/README.md) · [`005`](TSK-005-storage-minio/README.md) · [`006`](TSK-006-sessions-f01/README.md) · [`007`](TSK-007-accounts-f02-f05/README.md) · [`008`](TSK-008-media-avatar-f03/README.md) · [`009`](TSK-009-bdd-e2e-ep01/README.md) |
| Plano | [`implementation-plan/EP-01-conta-simplificada.md`](../../implementation-plan/EP-01-conta-simplificada.md) |

## Entradas

- [`docs/backend/`](../../docs/backend/README.md) (tech · modelagem · endpoints · componentes · sequências)
- Wireframe [`#ep01`](../../docs/wireframes/completo.html)

## Execução

- Filhas na ordem do Gantt; clone do repo **dentro** de cada folha; branch = nome da pasta
- TDD: unitário nas folhas SC/módulo; BDD e2e em TSK-009

## Saídas

- API `/v1` F01–F05 operacional (PG + MinIO lab)
- Critérios de pronto do plano

## Documentação

- Plano · Gantt · backend docs (links acima)
