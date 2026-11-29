# Tasks — Clozzy

**Por quê:** atividades executáveis do refinamento (pastas `TSK-<nn>-<titulo>`).  
**Gantt:** [`7.tasks.md`](../7.tasks.md).  
**Plano:** [`implementation-plan/`](../implementation-plan/README.md).  
**Processo:** [`core/processo/2.refinamento-tecnico`](../../core/processo/2.refinamento-tecnico/README.md).

## Escopo atual

EP01 Conta simplificada (backend + frontend).

## Árvore

```text
tasks/
├── TSK-001-conta-simplificada/
│   ├── TSK-002-scaffold-api/
│   ├── TSK-003-migration-ep01/
│   ├── TSK-004-auth-jwt/
│   ├── TSK-005-storage-minio/
│   ├── TSK-006-sessions-f01/
│   ├── TSK-007-accounts-f02-f08/
│   ├── TSK-008-media-avatar-f03/
│   ├── TSK-009-bdd-e2e-ep01/
│   ├── TSK-010-ui-componentes/
│   ├── TSK-011-web-sessao-f01/
│   ├── TSK-012-web-hub-f02/
│   ├── TSK-013-web-avatar-f03/
│   ├── TSK-014-web-cracha-f06/
│   ├── TSK-015-web-ciclo-vida-f08/
│   ├── TSK-016-e2e-integracao-ci/
│   ├── TSK-017-api-nome-f04/
│   ├── TSK-018-api-cracha-f06-f07/
│   ├── TSK-019-web-entrada-f01/
│   ├── TSK-020-web-configuracoes-f02-f04/
│   ├── TSK-021-web-tema-f05/
│   ├── TSK-022-web-cracha-f06-f07/
│   └── TSK-023-web-sair-f08/
└── 6aeb158bc595d3438795932d/   # legado Trello (benchmarking)
```

## Rollback

Remover `TSK-*` e entradas em `7.tasks.md` / `implementation-plan/`.
