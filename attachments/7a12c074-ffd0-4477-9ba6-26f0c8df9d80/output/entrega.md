# Entrega — backend EP01 Conta

## Feito (TSK-003…009, sobre o setup da TSK-002)
Código em [`clozzy/api/`](../../../clozzy/api/README.md).

| TSK | Entrega |
|-----|---------|
| 003 | Migration `accounts` · `sessions` · `media_assets` no schema `clozzy` (aplica e reverte) |
| 004 | Hash SHA-256 do `clientUuid` · JWT 30 d · Guard (assinatura, `exp`, `revoked_at`, `status=active`) |
| 005 | Porta `ObjectStorage` + MinIO · bucket privado criado no boot · URL assinada 1 h |
| 006 | `POST /v1/sessions` (todos os ramos, corrida) · limite por IP · sair |
| 008 | Avatar: tipo pelo conteúdo, ≤ 5 MiB, 512² WebP sem EXIF, ordem D9 |
| 007 | `GET /v1/me` · desativar · excluir (PII, foto e vínculo do UUID) |
| 009 | BDD e2e com PostgreSQL e MinIO reais |

## Verificado
- `typecheck` · `lint` · `build` ok · unitários 65/65 · e2e 40/40 ([`testes.txt`](testes.txt))
- API real (porta 3100): F01–F05, CORS da foto, 429 na 11ª chamada, nenhum `clientUuid`, JWT ou URL assinada no log
- `migration:run` / `revert` pela CLI no banco do lab

## Decisões além do plano
- Tabela de controle das migrations fixada em `public`: usuário e schema se chamam `clozzy` e o segundo `migration:run` falhava (coberto por teste)
- Sessão, desativar, excluir e avatar travam a linha da conta, evitando corridas entre eles
- `S3_REGION` (padrão `us-east-1`) · índice na FK `accounts.avatar_asset_id`
- Pacotes `@nestjs/*` na major 11 (a 12 do TypeORM e do JWT é só ESM)

## Pendências
- CI e Playwright: TSK-016 (depende do frontend); testado só no lab (arm64)
- `npm audit` em produção: 3 moderadas (`glob`/`minimatch` via TypeORM 0.3; correção exige TypeORM 1.x). A API não usa glob nas entidades
- Se a exclusão do objeto no storage falhar, só há log (job de limpeza fora do EP)
