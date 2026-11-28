# Implementation plan — EP01 Conta simplificada (front + backend)

**Por quê:** plano único e executável de F01–F05, da web à API.  
**Wireframe:** [`docs/wireframes/completo.html`](../../../clozzy/docs/wireframes/completo.html)#ep01  
**Backend:** [`tecnologia`](../../../clozzy/docs/backend/tecnologia.md) · [`modelagem`](../../../clozzy/docs/backend/modelagem-conta-simplificada.md) · [`endpoints`](../../../clozzy/docs/backend/endpoints-conta-simplificada.md) · [`componentes`](../../../clozzy/docs/backend/componentes-arquiteturais.md) · [`sequências`](../../../clozzy/docs/backend/diagramas-sequencia-conta-simplificada.md)  
**Frontend:** [`tecnologia`](../../../clozzy/docs/frontend/tecnologia.md) · [`componentes UI`](../../../clozzy/docs/components.md) · [`scaffold`](../../../clozzy/web/README.md)  
**Gantt / tasks:** [`7.tasks.md`](../../../clozzy/7.tasks.md) · [`tasks/`](../../../clozzy/tasks/README.md)

**Precedência:** comportamento = endpoints · telas = wireframe · onde este plano ajusta o refinamento ([Decisões](#decisões-de-integração)), vale o plano.

## Situação

| Parte | Hoje | Falta |
|-------|------|-------|
| `clozzy/api/` | não existe | TSK-002…009 |
| `clozzy/web/` | scaffold: sessão, rotas, `Button`, tokens; telas placeholder | TSK-010…015 |
| Integração | web testada só com API simulada | TSK-016 (e2e real + CI) |

## Escopo

| F | Capacidade | API | Web (rota · tela) | TSK |
|---|------------|-----|-------------------|-----|
| F01 | Sessão UUID / conta implícita | `POST /v1/sessions` | `/conta/sessao` · `SessionScreen` | 006 · 011 |
| F02 | Hub Conta | `GET /v1/me` | `/conta` · `AccountHub` | 007 · 012 |
| F03 | Foto de perfil | `POST` / `DELETE /v1/me/avatar` | `/conta/foto` · `AvatarScreen` | 008 · 013 |
| F04 | Crachá | sem API própria (`GET /v1/me`) | `/conta/cracha` · `BadgeScreen` | 014 |
| F05 | Sair / desativar / excluir / reativar | `DELETE /v1/sessions/current` · `POST /v1/me/deactivate` · `DELETE /v1/me` · `POST /v1/sessions` + `reactivate` | `/conta/sair` · `AccountLifecycleScreen` | 006 · 007 · 011 · 015 |

**Fora:** e-mail/senha/termos e handle/nome (EP21) · notificações (EP05) · Redis/fila · app nativo · PWA · OpenAPI gerado (só anotar `@nestjs/swagger`) · publicação em servidor.

## Arquitetura

```mermaid
flowchart LR
  W["Web :5173<br/>React 19 · Vite · Router · Query"] -->|"REST /v1 · Bearer · CORS"| A["API :3000<br/>NestJS 11"]
  A --> P[("PostgreSQL 16<br/>schema clozzy")]
  A -->|"S3: put · delete · assina"| M[("MinIO :9000<br/>bucket privado")]
  W -->|"GET assinado (1 h) · CORS"| M
```

Dependência entre módulos em **uma direção só**:

```text
Sessions ─→ Accounts ─→ Media ─→ Storage
   └──────────→ Auth ←── Accounts        (Auth lê as entidades; não importa módulo de domínio)
```

---

## Como utilizar

### Rodar (lab)

Os comandos da API passam a valer após TSK-002/003.

```bash
cd clozzy/api && cp .env.example .env
docker compose up -d                              # postgres · minio
npm install && npm run migration:run && npm run start:dev   # http://localhost:3000

cd clozzy/web && cp .env.example .env
npm install && npm run dev                        # http://localhost:5173
```

### API

```http
### F01 — entrar (reactivate opcional)
POST http://localhost:3000/v1/sessions
Content-Type: application/json

{ "clientUuid": "550e8400-e29b-41d4-a716-446655440000", "reactivate": false }
# → 200 { accessToken, tokenType, expiresIn, account, session, created } · 403 account_deactivated

### F02 / F04
GET http://localhost:3000/v1/me
Authorization: Bearer <accessToken>
# → 200 Account { id, handle, displayName, status, avatar, createdAt }

### F03
POST http://localhost:3000/v1/me/avatar
Authorization: Bearer <accessToken>
Content-Type: multipart/form-data; boundary=cz

--cz
Content-Disposition: form-data; name="file"; filename="avatar.jpg"
Content-Type: image/jpeg

< ./avatar.jpg
--cz--
# → 200 Account (avatar.url assinada)

DELETE http://localhost:3000/v1/me/avatar
Authorization: Bearer <accessToken>
# → 200 Account (avatar: null)

### F05
DELETE http://localhost:3000/v1/sessions/current
Authorization: Bearer <accessToken>
# → 204

POST http://localhost:3000/v1/me/deactivate
Authorization: Bearer <accessToken>
# → 204

DELETE http://localhost:3000/v1/me
Authorization: Bearer <accessToken>
# → 204
```

### Web (métodos públicos)

`apiFetch`, `ensureSession` e `endLocalSession` já existem; o restante é criado nas tasks.

```ts
import { apiFetch } from '@/shared/api/client'
import { ensureSession, signIn, endLocalSession } from '@/shared/auth/session'
import { useMe, useUploadAvatar, useRemoveAvatar, useAccountActions } from '@/features/account/api'
import { renderBadge } from '@/features/account/badge'

await apiFetch<Account>('/v1/me')        // Bearer + renova 1× em 401
await ensureSession()                    // SessionResponse | null (saiu)
await signIn({ reactivate: false })      // botão "entrar"; lança ApiError (403 account_deactivated)
endLocalSession({ forgetDevice: true })  // só excluir usa forgetDevice

const me = useMe()                       // query ['me']
useUploadAvatar().mutate(file)           // grava o Account devolvido em ['me']
useRemoveAvatar().mutate()
const { signOut, deactivate, remove } = useAccountActions() // mutações; limpam o aparelho só após 204
await renderBadge(me.data)               // Blob PNG do crachá
```

---

## Árvore de arquivos

`+` criar · `~` alterar. Unitários ao lado do arquivo testado.

```text
.github/workflows/clozzy.yml            +  typecheck · lint · test · build · e2e

clozzy/api/                             +
├── docker-compose.yml                  # postgres:16 · minio
├── .env.example · package.json
├── src/
│   ├── main.ts                         # prefixo /v1 (menos /health) · CORS · trust proxy
│   ├── app.module.ts
│   ├── common/                         # filtro do envelope · ValidationPipe · Pino · rate limit
│   ├── auth/                           # auth.module · jwt-auth.guard · jwt.strategy · token.service · client-uuid.hash
│   ├── sessions/                       # module · controller · service · dto/
│   ├── accounts/                       # module · me.controller · avatar.controller · accounts.service · entities/
│   ├── media/                          # module · media.service · image.processor · entities/
│   ├── storage/                        # module · object-storage.port · minio.adapter
│   └── database/                       # module · migrations/
└── test/bdd/                           # ep-01 · f01-sessao · f02-hub · f03-avatar · f05-ciclo-vida (.e2e-spec.ts)

clozzy/web/
├── playwright.config.ts                +
├── e2e/ep-01-conta.spec.ts             +
└── src/
    ├── app/
    │   ├── SessionBootstrap.tsx        ~  gate usa SessionScreen
    │   └── queryClient.ts              ~  account_deactivated reabre o gate
    ├── features/account/
    │   ├── api.ts                      +  useMe · avatar · useAccountActions
    │   ├── badge.ts · BadgeCard.tsx    +
    │   └── *Screen.tsx · AccountHub.tsx ~  (+ *.test.tsx)
    ├── shared/auth/session.ts          ~  signIn({ reactivate })
    └── shared/ui/                      +  Avatar · ListRow · Text · Skeleton · UuidLabel · TopBar ·
                                           Notice · ConfirmSheet · AvatarEditor · TabBar (.tsx + .module.css)
```

---

## Decisões de integração

Lacunas e conflitos encontrados ao juntar front e back.

| # | Ponto | Decisão |
|---|-------|---------|
| D1 | Refinamento tinha ciclos (Accounts↔Media, Sessions↔Accounts, Auth↔Sessions) | Direção única (diagrama acima). `AvatarController` fica em `accounts/`. Desativar/excluir revogam sessões dentro da transação do `AccountsService` |
| D2 | `POST /sessions` devolve `Account` com URL assinada; excluir apaga avatar | Ordem: 005 → 006 → 008 → 007 |
| D3 | CORS da API não especificado | `WEB_ORIGIN` (lab `http://localhost:5173`) · headers `Authorization`, `Content-Type` · sem credentials |
| D4 | MinIO comunitário não tem CORS por bucket e deixou de publicar imagem oficial | Imagem `cgr.dev/chainguard/minio@sha256:37919418497f2f8ac6ef5c18760fcd01d1c8f2d17d36723fae0cb2fae67d8093` · `MINIO_API_CORS_ALLOW_ORIGIN=$WEB_ORIGIN` · API cria o bucket privado ao subir. Em S3/R2: regra de CORS no bucket |
| D5 | URL assinada precisa de host acessível ao navegador | Assinar com `S3_PUBLIC_ENDPOINT` (padrão = `S3_ENDPOINT`) |
| D6 | Limite 10/min bloqueia a suíte e2e e confunde IPs atrás de proxy | `SESSIONS_RATE_LIMIT` (padrão 10) · `TRUST_PROXY` (padrão `false`) |
| D7 | PG 16 não tem `uuidv7()` | Gerar `public_id` na API; migration cria o schema `clozzy` |
| D8 | Erros fora do contrato | Mesmo envelope: 404 `not_found`, 500 `internal_error`; web mostra mensagem genérica |
| D9 | Consistência do avatar | Grava objeto → transação (asset, ponteiro, soft-delete do antigo) → apaga objeto antigo. Falhou a transação: apaga o novo. Falhou o delete: log |
| D10 | `signIn()` atual não reativa | `signIn({ reactivate })` limpa `signedOut` e abre a sessão; com `reactivate` não reaproveita request pendente. Falhou ou cancelou: `endLocalSession()` |
| D11 | `403` no meio da sessão (ex.: resposta do desativar perdida) | `QueryCache`/`MutationCache` `onError`: `account_deactivated` → reset de `['session']` → F01 com reativar |
| D12 | F05 na mesma aba não reabre o gate (hoje só em outra aba) | Após `204`: `endLocalSession()` → navegar `/conta` → `['session'] = null` → remover as demais queries |
| D13 | `fetch` não informa progresso de upload | Só `loading`; sem percentual (arquivo ≤ 5 MiB) |
| D14 | `navigator.share` exige gesto do usuário | Gerar o PNG ao abrir F04 (após `document.fonts.ready`); o toque só compartilha |
| D15 | URL do avatar vence em 1 h | `onError` da imagem → invalidar `['me']`, 1× por URL |

### Ambiente

| App | Variável | Lab |
|-----|----------|-----|
| api | `PORT` | `3000` |
| api | `DATABASE_URL` | Postgres do compose |
| api | `JWT_SECRET` | aleatório ≥ 32 bytes (HS256); não versionar |
| api | `WEB_ORIGIN` | `http://localhost:5173` |
| api | `S3_ENDPOINT` · `S3_PUBLIC_ENDPOINT` | `http://localhost:9000` |
| api | `S3_BUCKET` · `S3_ACCESS_KEY` · `S3_SECRET_KEY` | também viram o root do MinIO no compose |
| api | `MINIO_DATA_DIR` | `./data/minio` |
| api | `SESSIONS_RATE_LIMIT` · `TRUST_PROXY` | `10` · `false` |
| web | `VITE_API_BASE_URL` | `http://localhost:3000` |

---

## Contratos / classes

HTTP e DTOs (`Account`, `Session`, envelope `{ error: { code, message } }`): [`endpoints`](../../../clozzy/docs/backend/endpoints-conta-simplificada.md); a web espelha em `web/src/shared/api/types.ts`. Props e estados de tela: [`components.md`](../../../clozzy/docs/components.md).

```mermaid
classDiagram
  direction LR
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
  class AvatarController {
    +upload(file)
    +remove()
  }
  class AccountsService {
    +createImplicit(tx)
    +reactivate(tx, id)
    +replaceAvatar(accountId, buffer)
    +removeAvatar(accountId)
    +deactivate(id)
    +softDelete(id)
    +toDto(account)
  }
  class MediaService {
    +storeAvatar(accountId, buffer)
    +discard(assetId)
    +signedUrl(asset)
  }
  class TokenService {
    +hashClientUuid(uuid)
    +sign(sub, sid)
  }
  class ObjectStorage {
    <<port>>
    +put(key, body, mime)
    +delete(key)
    +signedGetUrl(key, ttlSec)
  }
  class MinioAdapter

  SessionsController --> SessionsService
  SessionsService --> TokenService
  SessionsService --> AccountsService
  MeController --> AccountsService
  AvatarController --> AccountsService
  AccountsService --> MediaService
  MediaService --> ObjectStorage
  MinioAdapter ..|> ObjectStorage
```

Controller → Service → TypeORM / `ObjectStorage`. Na web: tela → hooks de `features/account` → `apiFetch`; `shared/ui` não conhece API nem sessão.

## Modelos

| Onde | Modelo | Papel |
|------|--------|-------|
| PG | `accounts` · `sessions` · `media_assets` | DDL em [`modelagem`](../../../clozzy/docs/backend/modelagem-conta-simplificada.md) |
| Navegador (`localStorage`) | `clozzy.clientUuid` · `clozzy.signedOut` | credencial do aparelho · saiu |
| Navegador (`sessionStorage`) | `clozzy.token` | JWT por aba |
| Cache Query | `['session']` · `['me']` | sessão · `Account` |

---

## Sequências

API (ramos de F01–F05 e Guard): [`diagramas`](../../../clozzy/docs/backend/diagramas-sequencia-conta-simplificada.md), com a direção de módulos de D1.

### F01 — abrir, renovar e reativar (web)

```mermaid
sequenceDiagram
  actor U as Usuário
  participant G as SessionBootstrap
  participant S as session.ts
  participant A as API
  G->>S: ensureSession()
  alt saiu
    S-->>G: null → SessionScreen (entrar)
    U->>G: entrar
    G->>S: signIn({ reactivate: false })
  end
  S->>A: POST /v1/sessions
  alt 200
    A-->>S: accessToken + Account
    G-->>U: rotas da Conta
  else 403 account_deactivated
    G-->>U: ConfirmSheet reativar
    alt confirma
      G->>S: signIn({ reactivate: true })
      S->>A: POST /v1/sessions (reactivate)
    else cancela
      G->>S: endLocalSession()
    end
  end
  Note over S,A: em rota com Bearer, 401 → ensureSession() → repete 1×
```

### F03 e F05 (web ↔ API)

```mermaid
sequenceDiagram
  actor U as Usuário
  participant W as Web
  participant A as API
  participant M as MinIO
  U->>W: escolhe foto (valida tipo e 5 MiB, preview)
  W->>A: POST /v1/me/avatar
  A->>M: put
  A-->>W: 200 Account
  W->>M: GET avatar.url
  U->>W: sair / desativar / excluir + confirma
  W->>A: chamada F05
  alt 204
    A-->>W: ok
    W->>W: limpa aparelho (D12) → F01
  else erro
    A-->>W: error.code na sheet, nada muda
  end
```

---

## Ordem de execução

| TSK | Entrega | Após | Min | Aceite |
|-----|---------|------|-----|--------|
| [002](../../../clozzy/tasks/TSK-001-conta-simplificada/TSK-002-scaffold-api/README.md) | Nest · Common · CORS · compose | — | 30 | `GET /health` 200 |
| [003](../../../clozzy/tasks/TSK-001-conta-simplificada/TSK-003-migration-ep01/README.md) | migration + entidades | 002 | 25 | aplica e reverte |
| [004](../../../clozzy/tasks/TSK-001-conta-simplificada/TSK-004-auth-jwt/README.md) | hash · JWT · Guard | 003 | 30 | 401 sem token / sessão revogada |
| [005](../../../clozzy/tasks/TSK-001-conta-simplificada/TSK-005-storage-minio/README.md) | `ObjectStorage` + MinIO | 004 | 25 | put / URL assinada / delete |
| [006](../../../clozzy/tasks/TSK-001-conta-simplificada/TSK-006-sessions-f01/README.md) | sessões · `Account` (`toDto`) · sair | 005 | 40 | ramos F01 · 204 |
| [008](../../../clozzy/tasks/TSK-001-conta-simplificada/TSK-008-media-avatar-f03/README.md) | avatar | 006 | 40 | WebP 512² sem EXIF |
| [007](../../../clozzy/tasks/TSK-001-conta-simplificada/TSK-007-accounts-f02-f05/README.md) | hub · desativar · excluir | 008 | 35 | ciclo de vida |
| [009](../../../clozzy/tasks/TSK-001-conta-simplificada/TSK-009-bdd-e2e-ep01/README.md) | BDD e2e API | 007 | 45 | verde sem doubles |
| [010](../../../clozzy/tasks/TSK-001-conta-simplificada/TSK-010-ui-componentes/README.md) | primitivos e compostos | — | 45 | unitários + a11y |
| [011](../../../clozzy/tasks/TSK-001-conta-simplificada/TSK-011-web-sessao-f01/README.md) | F01 e reativação | 010 | 40 | D10 · D11 |
| [012](../../../clozzy/tasks/TSK-001-conta-simplificada/TSK-012-web-hub-f02/README.md) | F02 hub | 011 | 25 | loading · erro · placeholder |
| [013](../../../clozzy/tasks/TSK-001-conta-simplificada/TSK-013-web-avatar-f03/README.md) | F03 foto | 012 | 35 | salvar · remover · erros |
| [014](../../../clozzy/tasks/TSK-001-conta-simplificada/TSK-014-web-cracha-f04/README.md) | F04 crachá | 012 | 35 | baixar · compartilhar |
| [015](../../../clozzy/tasks/TSK-001-conta-simplificada/TSK-015-web-ciclo-vida-f05/README.md) | F05 sair / desativar / excluir | 011 | 25 | D12 |
| [016](../../../clozzy/tasks/TSK-001-conta-simplificada/TSK-016-e2e-integracao-ci/README.md) | e2e web + API + CI | 009 · 013 · 014 · 015 | 50 | verde sem doubles |

Frontend (010…015) roda **em paralelo** ao backend, com MSW. Caminho crítico: 320 min · esforço total: 525 min.

---

## BDDs (aceite)

Fonte até existir `docs/bdd.md`.

### API (TSK-009)

```gherkin
Cenário: F01 UUID novo cria conta e JWT
  Dado um clientUuid v4 nunca visto
  Quando POST /v1/sessions
  Então 200 com created=true, accessToken e Account status=active

Cenário: F01 UUID conhecido reusa conta
  Dado um clientUuid de conta ativa
  Quando POST /v1/sessions
  Então 200 com created=false e o mesmo Account.id

Cenário: F01 conta desativada
  Dado conta desativada
  Quando POST /v1/sessions com reactivate=false e depois reactivate=true
  Então 403 account_deactivated e depois 200 na mesma conta

Cenário: F02 hub
  Dado Bearer válido
  Quando GET /v1/me
  Então 200 Account

Cenário: F03 salvar e remover avatar
  Dado Bearer válido e JPEG até 5 MiB
  Quando POST /v1/me/avatar e depois DELETE /v1/me/avatar
  Então Account com avatar.url e depois avatar=null

Cenário: F03 arquivo recusado
  Dado Bearer válido
  Quando envio um arquivo acima de 5 MiB ou que não é JPEG/PNG/WebP
  Então 413 payload_too_large ou 415 unsupported_media_type

Cenário: F05 sair revoga só a sessão atual
  Dado Bearer válido
  Quando DELETE /v1/sessions/current
  Então 204, o Bearer passa a 401 e o UUID reabre a mesma conta

Cenário: F05 excluir desvincula o UUID
  Dado Bearer válido
  Quando DELETE /v1/me
  Então 204 e o mesmo UUID cria outra conta
```

### Web + API (TSK-016)

```gherkin
Cenário: primeira abertura
  Dado um navegador sem dados
  Quando abro /
  Então vejo o hub Conta com @voce e foto vazia

Cenário: foto no hub e no crachá
  Dado o hub aberto
  Quando salvo uma foto
  Então ela aparece no hub e no crachá, e "remover" volta ao placeholder

Cenário: baixar o crachá
  Dado uma conta com foto
  Quando toco em "baixar cartão"
  Então recebo um PNG

Cenário: sair e entrar
  Dado o hub aberto
  Quando confirmo sair e toco em "entrar"
  Então volto à mesma conta

Cenário: desativar e reativar
  Dado o hub aberto
  Quando confirmo desativar e toco em "entrar"
  Então sou perguntado se quero reativar
  E cancelar me mantém fora
  E confirmar volta à mesma conta

Cenário: excluir
  Dado o hub aberto
  Quando confirmo excluir e toco em "entrar"
  Então entro em uma conta nova

Cenário: saída em outra aba
  Dado duas abas abertas
  Quando saio em uma
  Então a outra mostra "entrar"
```

---

## Critério de pronto

1. Do zero, os comandos de [Rodar](#rodar-lab) sobem PG, MinIO, API e web
2. Endpoints do Escopo conforme contrato; Guard valida assinatura, `exp`, `revoked_at` e `status=active`
3. F01–F05 na web contra a API real, com os estados de [`components.md`](../../../clozzy/docs/components.md#estados-de-tela), em largura mobile e desktop
4. Web: `typecheck` · `lint` · `test` · `build` verdes; API: unitários verdes
5. BDD e2e da API e Playwright verdes no CI, sem doubles
6. `clientUuid` e JWT fora de URL e log

## Viabilidade e riscos

**Viável** com a stack definida. Verificado em 2026-11-28 (arm64): a imagem MinIO de D4 sobe e o CORS libera só a origem configurada. API ainda não implementada, então o restante não foi testado integrado.

| Risco | Tratamento |
|-------|------------|
| Imagem de terceiro / MinIO comunitário descontinuado | Fixar o digest; a porta `ObjectStorage` permite trocar por outro S3. Conferir escrita no volume em Linux (TSK-002) |
| XSS lê `clientUuid` (vale como senha) | Sem script de terceiro; CSP na publicação; login formal no EP21 |
| Perda do `clientUuid` | Sem recuperação até EP21 |
| Resposta do excluir perdida | A renovação cria conta nova; aceito no EP01 |
| Identidade final ainda com pendência de aprovação | Cores só via `tokens.css`; trocar não mexe em componente |
| Retenção de IP/UA | Confirmar prazo com jurídico; job fora do EP |

**Publicação (fora do EP01):** HTTPS · fallback para `index.html` · `WEB_ORIGIN` · `S3_PUBLIC_ENDPOINT` · `TRUST_PROXY` · segredos fora do repositório.

## Rollback

`git revert` do commit deste plano (volta ao plano só de backend e às tasks 002…009).
