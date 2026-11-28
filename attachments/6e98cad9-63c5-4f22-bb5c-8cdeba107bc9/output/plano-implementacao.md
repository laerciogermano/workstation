# Implementation plan — EP01 Conta simplificada (backend)

**Por quê:** plano executável do backend F01–F05 a partir do refinamento.  
**Wireframe:** [`docs/wireframes/completo.html`](../docs/wireframes/completo.html)#ep01  
**Irmãs (entrada):** [`tecnologia`](../docs/backend/tecnologia.md) · [`modelagem`](../docs/backend/modelagem-conta-simplificada.md) · [`endpoints`](../docs/backend/endpoints-conta-simplificada.md) · [`componentes`](../docs/backend/componentes-arquiteturais.md) · [`sequências`](../docs/backend/diagramas-sequencia-conta-simplificada.md)  
**Gantt / tasks:** [`7.tasks.md`](../7.tasks.md) · [`tasks/`](../tasks/README.md)  
**Próximo card:** Implementar (`2a15f511`) → Implantar (`9542ac1a`)

**Stack:** NestJS 11 · Node 22/TS · PostgreSQL 16 · TypeORM · JWT · MinIO (disco local)

---

## Escopo

| ID | Capacidade | Endpoint / efeito |
|----|------------|-------------------|
| F01 | Sessão UUID / conta implícita | `POST /v1/sessions` |
| F02 | Hub Conta | `GET /v1/me` |
| F03 | Foto perfil | `POST/DELETE /v1/me/avatar` |
| F04 | Crachá | front a partir de `GET /me` — sem API |
| F05 | Sair / desativar / excluir / reativar | `DELETE /sessions/current` · `POST /me/deactivate` · `DELETE /me` · `POST /sessions` + `reactivate` |

**Fora:** e-mail/senha/termos (EP21) · Redis/fila · OpenAPI gerado (só anotar `@nestjs/swagger` nas rotas)

**Resultado:** API `/v1` sobe com PG + MinIO; F01–F05 cobertos por unitário + BDD e2e.

---

## Como utilizar

```bash
# Lab: PG + MinIO (data dir local) + API
docker compose -f api/docker-compose.yml up -d   # postgres · minio
cd api && npm run start:dev
```

```http
### F01 — entrar / bootstrap
POST /v1/sessions
Content-Type: application/json

{ "clientUuid": "550e8400-e29b-41d4-a716-446655440000" }

# → 200 { accessToken, tokenType, expiresIn, account, session, created }
```

```http
### F02 / F04 — hub / crachá
GET /v1/me
Authorization: Bearer <accessToken>

# → 200 Account { id, handle, displayName, status, avatar, createdAt }
```

```http
### F03 — avatar
POST /v1/me/avatar
Authorization: Bearer <accessToken>
Content-Type: multipart/form-data

file=@avatar.jpg

# → 200 Account (avatar.url assinada TTL 1h)
```

```http
### F05 — sair / desativar / excluir
DELETE /v1/sessions/current
Authorization: Bearer <accessToken>
# → 204

POST /v1/me/deactivate
Authorization: Bearer <accessToken>
# → 204

DELETE /v1/me
Authorization: Bearer <accessToken>
# → 204

### reativar
POST /v1/sessions
Content-Type: application/json

{ "clientUuid": "550e8400-e29b-41d4-a716-446655440000", "reactivate": true }
```

---

## Árvore de arquivos

```text
api/
├── docker-compose.yml          # postgres:16 · minio (MINIO_DATA_DIR)
├── .env.example
├── package.json
├── src/
│   ├── main.ts
│   ├── app.module.ts
│   ├── common/                 # filter envelope · ValidationPipe · Pino
│   ├── auth/                   # hash SHA-256 · JwtService · Guard · Strategy
│   │   ├── auth.module.ts
│   │   ├── jwt-auth.guard.ts
│   │   ├── jwt.strategy.ts
│   │   ├── client-uuid.hash.ts
│   │   └── *.spec.ts
│   ├── sessions/
│   │   ├── sessions.module.ts
│   │   ├── sessions.controller.ts
│   │   ├── sessions.service.ts
│   │   ├── dto/
│   │   └── *.spec.ts
│   ├── accounts/
│   │   ├── accounts.module.ts
│   │   ├── me.controller.ts
│   │   ├── accounts.service.ts
│   │   ├── entities/account.entity.ts
│   │   └── *.spec.ts
│   ├── media/
│   │   ├── media.module.ts
│   │   ├── avatar.controller.ts
│   │   ├── media.service.ts
│   │   ├── entities/media-asset.entity.ts
│   │   └── *.spec.ts
│   ├── storage/
│   │   ├── storage.module.ts
│   │   ├── object-storage.port.ts
│   │   └── minio.adapter.ts
│   └── database/
│       ├── database.module.ts
│       └── migrations/         # EP01 accounts · sessions · media_assets
└── test/
    └── bdd/
        ├── ep-01-conta-simplificada.e2e-spec.ts
        ├── f01-sessao.e2e-spec.ts
        ├── f02-hub.e2e-spec.ts
        ├── f03-avatar.e2e-spec.ts
        └── f05-ciclo-vida.e2e-spec.ts
```

Unitários ao lado do módulo. BDD e2e sob `test/bdd/` (app real + PG + MinIO — sem mock).

---

## Ordem de execução (Gantt)

```text
TSK-001 Conta simplificada (épico)
  TSK-002 scaffold Nest + Common
    → TSK-003 migration EP01
    → TSK-004 Auth (hash · JWT · Guard)
    → TSK-005 Storage MinIO (porta)
    → TSK-006 Sessions F01 + sair       ⎫
    → TSK-007 Accounts F02 + F05        ⎬ após TSK-004; Media após TSK-005
    → TSK-008 Media F03                 ⎭
    → TSK-009 BDD e2e EP01
```

| TSK | Origem | Entrega | Aceite |
|-----|--------|---------|--------|
| [001](../tasks/TSK-001-conta-simplificada/README.md) | EP01 | guarda-chuva F01–F05 | critérios de pronto do plano |
| [002](../tasks/TSK-001-conta-simplificada/TSK-002-scaffold-api/README.md) | infra | Nest app · Common · health · compose | `GET /health` 200 |
| [003](../tasks/TSK-001-conta-simplificada/TSK-003-migration-ep01/README.md) | modelagem | migration `accounts`/`sessions`/`media_assets` | DDL aplica / rollback |
| [004](../tasks/TSK-001-conta-simplificada/TSK-004-auth-jwt/README.md) | auth | hash UUID · issue/validate JWT · Guard | 401 sem Bearer; sid revogado → 401 |
| [005](../tasks/TSK-001-conta-simplificada/TSK-005-storage-minio/README.md) | storage | `ObjectStorage` + MinIO adapter | put/getSigned/delete no disco local |
| [006](../tasks/TSK-001-conta-simplificada/TSK-006-sessions-f01/README.md) | F01·F05 | `POST /sessions` · `DELETE /sessions/current` | ramos F01 + sair 204 |
| [007](../tasks/TSK-001-conta-simplificada/TSK-007-accounts-f02-f05/README.md) | F02·F05 | `GET /me` · deactivate · `DELETE /me` | hub + ciclo de vida |
| [008](../tasks/TSK-001-conta-simplificada/TSK-008-media-avatar-f03/README.md) | F03 | avatar upload/remove | 512² WebP · EXIF off · Account |
| [009](../tasks/TSK-001-conta-simplificada/TSK-009-bdd-e2e-ep01/README.md) | EP01 | BDD e2e F01–F05 | suíte verde sem doubles |

Detalhe: [`7.tasks.md`](../7.tasks.md).

---

## Sequências

Canônico: [`diagramas-sequencia-conta-simplificada.md`](../docs/backend/diagramas-sequencia-conta-simplificada.md).

| Fluxo | Atores |
|-------|--------|
| F01 | Cliente → Sessions → Auth → Accounts → Postgres |
| Guard | Cliente → AuthGuard → Auth → Postgres → Handler |
| F02/F04 | Cliente → Accounts → (Storage signed URL) → Postgres |
| F03 | Cliente → Media → Storage → Postgres |
| F05 | Cliente → Sessions/Accounts → Media/Storage → Postgres |

---

## Contratos / classes

Contrato HTTP: [`endpoints-conta-simplificada.md`](../docs/backend/endpoints-conta-simplificada.md).  
Módulos: [`componentes-arquiteturais.md`](../docs/backend/componentes-arquiteturais.md).

```mermaid
classDiagram
  direction TB
  class SessionsController {
    +create(dto, req)
    +revokeCurrent()
  }
  class SessionsService {
    +openSession(clientUuid, reactivate, meta)
    +revoke(sessionId)
  }
  class MeController {
    +getMe()
    +deactivate()
    +deleteMe()
  }
  class AccountsService {
    +findActiveById(id)
    +createImplicit()
    +reactivate(id)
    +deactivate(id)
    +softDelete(id)
    +toDto(account)
  }
  class AvatarController {
    +upload(file)
    +remove()
  }
  class MediaService {
    +replaceAvatar(accountId, buffer)
    +removeAvatar(accountId)
  }
  class AuthModule {
    +hashClientUuid(uuid)
    +sign(sub, sid)
    +JwtAuthGuard
  }
  class ObjectStorage {
    <<port>>
    +put(key, body, mime)
    +delete(key)
    +signedGetUrl(key, ttlSec)
  }
  class MinioAdapter {
    +put()
    +delete()
    +signedGetUrl()
  }

  SessionsController --> SessionsService
  SessionsService --> AuthModule
  SessionsService --> AccountsService
  MeController --> AccountsService
  AvatarController --> MediaService
  MediaService --> ObjectStorage
  MediaService --> AccountsService
  MinioAdapter ..|> ObjectStorage
```

Fronteira: HTTP → Controller (DTO) → Service → TypeORM / `ObjectStorage`. Controllers sem SQL/MinIO direto.

---

## Modelos

DDL canônico: [`modelagem-conta-simplificada.md`](../docs/backend/modelagem-conta-simplificada.md).

| Entidade | Papel |
|----------|--------|
| `Account` | `public_id`, handle, display_name, avatar_asset_id, status |
| `Session` | `client_uuid_hash`, revoked_at, last_seen_at |
| `MediaAsset` | kind=`avatar`, storage_key, soft-delete |

DTOs API: `Account` · `Session` · envelope `{ error: { code, message } }`.

---

## BDDs (aceite)

Fonte até existir `docs/bdd.md` — critérios derivados de F01–F05:

```gherkin
Cenário: F01 UUID novo cria conta e JWT
  Dado um clientUuid v4 nunca visto
  Quando POST /v1/sessions com esse UUID
  Então 200 com created=true, accessToken e Account status=active

Cenário: F01 UUID conhecido reusa conta
  Dado um clientUuid já vinculado a conta active
  Quando POST /v1/sessions
  Então 200 com created=false e o mesmo Account.id

Cenário: F01 conta desativada sem reactivate
  Dado conta deactivated para o UUID
  Quando POST /v1/sessions com reactivate=false
  Então 403 account_deactivated

Cenário: F02 hub
  Dado Bearer válido
  Quando GET /v1/me
  Então 200 Account (handle null ⇒ UI @voce)

Cenário: F03 salvar e remover avatar
  Dado Bearer válido e JPEG ≤5MiB
  Quando POST /v1/me/avatar e depois DELETE /v1/me/avatar
  Então Account com avatar.url e depois avatar=null

Cenário: F05 sair revoga só a sessão atual
  Dado Bearer válido
  Quando DELETE /v1/sessions/current
  Então 204 e o mesmo Bearer passa a 401; UUID ainda reabre a conta

Cenário: F05 excluir desvincula UUID
  Dado Bearer válido
  Quando DELETE /v1/me
  Então 204; novo POST /sessions com o mesmo UUID cria outra conta (created=true)
```

---

## Critério de pronto

1. Compose sobe PG + MinIO (disco local) + API
2. Migration EP01 aplicada; índices das queries críticas presentes
3. Todos os endpoints da tabela Escopo respondem conforme contrato
4. Guard valida assinatura + `exp` + `revoked_at` + `status=active`
5. Unitários dos services verdes; BDD e2e F01–F05 verde
6. Sem `clientUuid` em logs; JWT só no header após F01

## Rollback

- Remover `implementation-plan/` (este arquivo + README) e linhas nos índices
- Remover `7.tasks.md` e pastas `tasks/TSK-*` criadas neste plano
- Código `api/` (quando existir): dropar schema / `docker compose down -v`

## Próximos passos

→ Card **Implementar**: executar TSK-002…009 na ordem do Gantt (clone na pasta da task, branch = nome da pasta)  
→ Card **Implantar**: expor lab (compose + env + health)
