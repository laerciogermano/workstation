# Implementation plan — EP01 Conta simplificada (front + backend)

**Por quê:** plano único e executável de F01–F08 (Configurações), da web à API.  
**Telas:** [`hi-fi`](../docs/prototipo-hifi/index.html)`?ep=EP01` · [`wireframe`](../docs/wireframes/completo.html)#ep01  
**Backend:** [`tecnologia`](../docs/backend/tecnologia.md) · [`modelagem`](../docs/backend/modelagem-conta-simplificada.md) · [`endpoints`](../docs/backend/endpoints-conta-simplificada.md) · [`componentes`](../docs/backend/componentes-arquiteturais.md) · [`sequências`](../docs/backend/diagramas-sequencia-conta-simplificada.md)  
**Frontend:** [`tecnologia`](../docs/frontend/tecnologia.md) · [`componentes UI`](../docs/components.md) · [`scaffold`](../web/README.md)  
**Gantt / tasks:** [`7.tasks.md`](../7.tasks.md) · [`tasks/`](../tasks/README.md)

**Precedência:** telas, textos e visual = hi-fi filtrado no EP01 · comportamento = endpoints + [contratos novos](#contratos-novos) · onde este plano ajusta ([Decisões](#decisões)), vale o plano.

## Situação (2026-11-29)

| Parte | Hoje | Falta |
|-------|------|-------|
| `clozzy/api/` | TSK-002…009: sessão, `/me`, avatar, ciclo de vida | nome (017) · crachá (018) |
| `clozzy/web/` | TSK-010…015 no desenho anterior ao hi-fi (MSW) | adequar ao hi-fi (019…023) |
| Integração | só API simulada | e2e real + CI (016) |

## O que o hi-fi mudou

| F | Antes | Agora |
|---|-------|-------|
| F01 | tela com UUID e botão | entrada silenciosa, segue sozinha para o Random Call |
| F02 | hub “Conta”, `@voce`, menu embaixo | **Configurações**: foto + nome editável; mobile com ← e sem menu |
| F03 | textos antigos | textos e botões do hi-fi |
| F04 | não existia | **Alterar nome** (API nova) |
| F05 | não existia | **Tema** escuro ou claro |
| F06 | crachá sem QR, com compartilhar | **Cartão de autenticação** com QR; só baixar |
| F07 | fora do plano | **Entrar com crachá** (API nova) |
| F08 | “sair” | mesmo ciclo, tela e textos novos |

## Escopo

| F | Tela · rota | API | TSK |
|---|-------------|-----|-----|
| F01 | `EntryScreen` · gate | `POST /v1/sessions` | 019 |
| F02 | `SettingsScreen` · `/conta` | `GET /v1/me` · `PATCH /v1/me` | 020 |
| F03 | `AvatarScreen` · `/conta/foto` | `POST` / `DELETE /v1/me/avatar` | 020 |
| F04 | `NameScreen` · `/conta/nome` | `PATCH /v1/me` **novo** | 017 · 020 |
| F05 | `ThemeScreen` · `/conta/tema` | — (aparelho) | 021 |
| F06 | `BadgeScreen` · `/conta/cracha` | `GET /v1/me` · `GET /v1/me/badge` **novo** | 018 · 022 |
| F07 | `BadgeSignInScreen` · `/entrar/cracha` | `POST /v1/sessions/badge` **novo** | 018 · 022 |
| F08 | `AccountLifecycleScreen` · `/conta/sair` | `DELETE /v1/sessions/current` · `POST /v1/me/deactivate` · `DELETE /v1/me` | 023 |

**Fora:** Random Call (EP02) · notificações (EP05) · compartilhar (EP15) · anel de stories (EP17) · e-mail, senha, termos e `@handle` (EP21) · cidade no card · trocar o código do crachá · Redis/fila · app nativo · PWA · publicação em servidor.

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

```bash
cd clozzy/api && cp .env.example .env
echo "JWT_SECRET=$(openssl rand -base64 32)" >> .env
echo "BADGE_SECRET=$(openssl rand -base64 32)" >> .env   # TSK-018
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

### F02 / F06
GET http://localhost:3000/v1/me
Authorization: Bearer <accessToken>
# → 200 Account { id, handle, displayName, status, avatar, createdAt }

### F02 / F04 — nome
PATCH http://localhost:3000/v1/me
Authorization: Bearer <accessToken>
Content-Type: application/json

{ "displayName": "Lara" }
# → 200 Account · "" ou null volta a "Sem nome"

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

### F06 — código do cartão
GET http://localhost:3000/v1/me/badge
Authorization: Bearer <accessToken>
# → 200 { "code": "7K3M-9QXT-2HFD-W8NB" } · Cache-Control: no-store

### F07 — entrar com crachá
POST http://localhost:3000/v1/sessions/badge
Content-Type: application/json

{ "clientUuid": "9b2f1c3e-0d7a-4a51-9c1e-6f0a2b7d4e11", "code": "7K3M-9QXT-2HFD-W8NB" }
# → 200 igual ao POST /sessions · 400 invalid_badge_code · 403 account_deactivated

### F08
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

```ts
import { ensureSession, signIn, signInWithBadge, endLocalSession } from '@/shared/auth/session'
import { useMe, useUpdateName, useUploadAvatar, useRemoveAvatar, useBadge, useAccountActions } from '@/features/account/api'
import { renderBadge } from '@/features/account/badge'
import { useTheme } from '@/shared/theme/theme'

await ensureSession()                                  // SessionResponse | null (saiu)
await signIn({ reactivate: false })                    // "Entrar"
await signInWithBadge({ code, reactivate: false })     // novo: grava o token e zera o cache
endLocalSession({ forgetDevice: true })                // só excluir usa forgetDevice

const me = useMe()                                     // query ['me']
useUpdateName().mutate('Lara')                         // novo
useUploadAvatar().mutate(file)
useRemoveAvatar().mutate()
const badge = useBadge()                               // novo: { code }, gcTime 0
await renderBadge(me.data, badge.data.code)            // PNG com QR
const { theme, setTheme } = useTheme()                 // novo: 'preto' | 'branco-preto'
```

---

## Árvore de arquivos

Só o que muda a partir de hoje. `+` criar · `~` alterar · `−` remover.

```text
.github/workflows/clozzy.yml                      +  TSK-016

clozzy/api/
├── .env.example · docker-compose.yml             ~  BADGE_SECRET
├── src/
│   ├── auth/badge-code.ts (+ spec)               +  deriva · normaliza · hash
│   ├── sessions/                                 ~  controller · service · dto/badge-session.dto +
│   ├── accounts/                                 ~  me.controller · accounts.service · entities/account · dto/update-me.dto +
│   └── database/migrations/*-ep01-cracha.ts      +
└── test/bdd/                                     +  f04-nome · f07-cracha (.e2e-spec.ts)

clozzy/web/
├── index.html                                    ~  aplica o tema antes de pintar
├── playwright.config.ts · e2e/ep-01-conta.spec.ts +
└── src/
    ├── app/
    │   ├── SessionBootstrap.tsx                  ~  gate usa EntryScreen; libera /entrar/cracha
    │   ├── routes.tsx · AppShell.tsx             ~  `/`, nome, tema, crachá; menu só no desktop
    │   └── HomePlaceholder.tsx                   +  lugar do Random Call até o EP02
    ├── features/account/
    │   ├── EntryScreen · NameScreen · ThemeScreen · BadgeSignInScreen (.tsx + testes)  +
    │   ├── SettingsScreen.tsx                    ~  era AccountHub
    │   ├── SessionScreen.tsx                     −
    │   ├── api.ts · badge.ts · BadgeCard.tsx · BadgeScreen.tsx   ~
    │   └── AvatarScreen · AccountLifecycleScreen ~
    ├── shared/auth/session.ts                    ~  signInWithBadge
    ├── shared/theme/theme.ts                     +
    └── shared/ui/                                ~  tokens.css · ListRow (ícone) · TabBar → Rail · − UuidLabel se sem uso
```

---

## Decisões

| # | Ponto | Decisão |
|---|-------|---------|
| D1 | Ciclos entre módulos | Direção única (diagrama). `AvatarController` em `accounts/`; desativar/excluir revogam sessões na transação do `AccountsService` |
| D2 | `POST /sessions` devolve URL assinada; excluir apaga avatar | Storage antes de sessões e avatar |
| D3 | CORS | `WEB_ORIGIN` · headers `Authorization`, `Content-Type` · sem credentials · métodos incluem `PATCH` |
| D4 | MinIO sem imagem oficial nem CORS por bucket | `cgr.dev/chainguard/minio@sha256:37919418497f2f8ac6ef5c18760fcd01d1c8f2d17d36723fae0cb2fae67d8093` · `MINIO_API_CORS_ALLOW_ORIGIN=$WEB_ORIGIN` · API cria o bucket privado |
| D5 | URL assinada no navegador | Assinar com `S3_PUBLIC_ENDPOINT` |
| D6 | Rate limit | `SESSIONS_RATE_LIMIT` (10/min) · `BADGE_RATE_LIMIT` (5/min) · `TRUST_PROXY` |
| D7 | PG 16 sem `uuidv7()` | `public_id` gerado na API |
| D8 | Erros fora do contrato | Mesmo envelope (404, 500); web mostra mensagem genérica |
| D9 | Consistência do avatar | Grava objeto → transação → apaga o antigo; falhou, apaga o novo |
| D10 | Reativar | `signIn({ reactivate })` não reaproveita request pendente; falhou ou cancelou: `endLocalSession()` |
| D11 | `403` no meio da sessão | `account_deactivated` → reset de `['session']` → entrada com reativar |
| D12 | F08 na mesma aba | Após `204`: `endLocalSession()` → `['session'] = null` → remover as demais queries |
| D13 | Progresso de upload | Só `loading` |
| D14 | PNG do cartão | Gerado ao abrir F06, após `document.fonts.ready`; o toque só baixa |
| D15 | URL do avatar vence em 1 h | `onError` → invalidar `['me']`, 1× por URL |
| D16 | F01 sem botão | Mostra símbolo + “Você já está dentro.” enquanto abre a sessão; conta nova (`created`) fica 1,8 s (toque adianta), conta existente segue direto |
| D17 | Random Call é do EP02 | F01 vai para `/`; no EP01 é `HomePlaceholder` com botão Configurações. EP02 troca só o conteúdo |
| D18 | Estado “saiu” não está desenhado | Visual do F01 com **Entrar** e **Entrar com crachá** (única porta do F07) |
| D19 | Menu | Mobile: sem menu; F02 tem ← para `/`. Desktop (≥ 768 px): lateral com Random Call e Configurações |
| D20 | Nome | Campo no card do F02 salva ao sair do campo ou Enter; F04 salva no botão e volta. `trim`, ≤ 30, vazio = `null` = “Sem nome” |
| D21 | Cidade no card (hi-fi: “Curitiba”) | Não entra: sem fonte de dado no EP01. `Account` não muda |
| D22 | Cartão | Segue o hi-fi: `handle ?? '@voce'`, “conta ativa · `<8 últimos de Account.id>`”, QR, só **Baixar cartão** |
| D23 | Código do crachá vale como senha | 16 caracteres Crockford base32 (80 bits) = HMAC(`BADGE_SECRET`, `Account.id` + versão). Banco guarda só o SHA-256. Nunca em URL, log ou `localStorage`; QR contém só o código |
| D24 | Aparelho que entra por crachá | O `clientUuid` passa a apontar para a conta do código; a conta anterior do aparelho fica sem vínculo (não é apagada) |
| D25 | Digitar código (sem desenho) | Campo + **Entrar**; aceita sem hífen e minúsculas (`O→0`, `I/L→1`) |
| D26 | Leitura do QR | `getUserMedia` + `jsqr`; geração com `qrcode-generator`. Câmera negada ou ausente: abre o campo de código |
| D27 | Tema | `localStorage['clozzy.tema']`; `data-tema` no `<html>` antes de pintar; `theme-color` acompanha |
| D28 | “Branco preto” não é token da marca | Definir em `web/…/tokens.css`: superfície `#FFF` · superfície 2 `#F2F2F2` · chip `#E9E9E9` · linha `#E0E0E0` · apoio `#666` · título `#000` · texto `#1A1A1A` · botão `#000`/`#FFF`. Logos de fundo claro; F01 usa `simbolo-branco-arco-preto.svg` |
| D29 | Textos do F08 prometem e-mail (EP21) e conta nova | Manter “Vai sair deste aparelho?” + “Ao tocar em entrar, você volta para esta mesma conta.”; sem aviso de e-mail. Sair age direto; desativar e excluir pedem `ConfirmSheet` |

### Ambiente

| App | Variável | Lab |
|-----|----------|-----|
| api | `PORT` | `3000` |
| api | `DATABASE_URL` | Postgres do compose |
| api | `JWT_SECRET` · `BADGE_SECRET` **novo** | aleatórios ≥ 32 bytes, diferentes; não versionar |
| api | `WEB_ORIGIN` | `http://localhost:5173` |
| api | `S3_ENDPOINT` · `S3_PUBLIC_ENDPOINT` | `http://localhost:9000` |
| api | `S3_BUCKET` · `S3_ACCESS_KEY` · `S3_SECRET_KEY` | também viram o root do MinIO no compose |
| api | `MINIO_DATA_DIR` | `./data/minio` |
| api | `SESSIONS_RATE_LIMIT` · `BADGE_RATE_LIMIT` · `TRUST_PROXY` | `10` · `5` · `false` |
| web | `VITE_API_BASE_URL` | `http://localhost:3000` |

---

## Contratos novos

Os demais seguem em [`endpoints`](../docs/backend/endpoints-conta-simplificada.md). TSK-017 e 018 levam estes para lá e para a modelagem.

| Método · path | Auth | Body | Resposta | Erros |
|---------------|------|------|----------|-------|
| `PATCH /v1/me` | Bearer | `{ displayName: string \| null }` | `200 Account` | `400 validation_error` (> 30, caractere de controle, outro campo) |
| `GET /v1/me/badge` | Bearer | — | `200 { code }` · `no-store`; grava o hash se mudou | `401` |
| `POST /v1/sessions/badge` | — | `{ clientUuid, code, reactivate? }` | `200` como `POST /sessions`, `created: false` | `400 invalid_badge_code` · `403 account_deactivated` · `429` |

| Ação | Efeito no crachá |
|------|------------------|
| Sair · desativar | código continua válido (desativada pede `reactivate`) |
| Excluir | `badge_code_hash = null` → `invalid_badge_code` |

`POST /v1/sessions/badge`, em uma transação: acha a conta pelo hash → trava → revoga a sessão ativa do `clientUuid` → cria sessão na conta do código.

## Classes

```mermaid
classDiagram
  direction LR
  class SessionsController {
    +create(dto, req)
    +createFromBadge(dto, req)
    +revokeCurrent()
  }
  class SessionsService {
    +openSession(clientUuid, reactivate, meta)
    +openByBadge(clientUuid, code, reactivate, meta)
    +revoke(sessionId)
  }
  class MeController {
    +getMe()
    +updateMe(dto)
    +getBadge()
    +deactivate()
    +deleteMe()
  }
  class AvatarController {
    +upload(file)
    +remove()
  }
  class AccountsService {
    +createImplicit(tx)
    +rename(id, displayName)
    +badgeCode(id)
    +findByBadge(tx, hash)
    +reactivate(tx, id)
    +replaceAvatar(accountId, buffer)
    +removeAvatar(accountId)
    +deactivate(id)
    +softDelete(id)
    +toDto(account)
  }
  class BadgeCodeService {
    +derive(publicId, version)
    +normalize(input)
    +hash(code)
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
  SessionsService --> BadgeCodeService
  SessionsService --> AccountsService
  MeController --> AccountsService
  AvatarController --> AccountsService
  AccountsService --> BadgeCodeService
  AccountsService --> MediaService
  MediaService --> ObjectStorage
  MinioAdapter ..|> ObjectStorage
```

`BadgeCodeService` fica em `auth/`. Na web: tela → hooks de `features/account` → `apiFetch`; `shared/ui` não conhece API nem sessão.

## Modelos

| Onde | Modelo | Papel |
|------|--------|-------|
| PG | `accounts` · `sessions` · `media_assets` | DDL em [`modelagem`](../docs/backend/modelagem-conta-simplificada.md) |
| PG **novo** | `accounts.badge_version` · `accounts.badge_code_hash` | crachá |
| Navegador (`localStorage`) | `clozzy.clientUuid` · `clozzy.signedOut` · `clozzy.tema` **novo** | credencial · saiu · tema |
| Navegador (`sessionStorage`) | `clozzy.token` | JWT por aba |
| Cache Query | `['session']` · `['me']` · `['badge']` | sessão · `Account` · código |

```sql
alter table accounts
  add column badge_version int not null default 1,
  add column badge_code_hash bytea;
create unique index accounts_badge_code_uidx on accounts (badge_code_hash) where badge_code_hash is not null;
```

---

## Sequências

Rotas já implementadas: [`diagramas`](../docs/backend/diagramas-sequencia-conta-simplificada.md).

### F01 — entrada

```mermaid
sequenceDiagram
  actor U as Usuário
  participant G as SessionBootstrap
  participant S as session.ts
  participant A as API
  G->>S: ensureSession()
  alt saiu
    S-->>G: null → Entrar · Entrar com crachá
  else abre
    G-->>U: “Você já está dentro.”
    S->>A: POST /v1/sessions
    alt 200
      A-->>S: accessToken + Account + created
      G-->>U: / (conta nova: após 1,8 s ou toque)
    else 403 account_deactivated
      G-->>U: ConfirmSheet reativar
    end
  end
  Note over S,A: em rota com Bearer, 401 → ensureSession() → repete 1×
```

### F06 → F07 — cartão e entrada por crachá

```mermaid
sequenceDiagram
  actor U as Usuário
  participant W1 as Aparelho A
  participant W2 as Aparelho B (saiu)
  participant A as API
  participant DB as Postgres
  U->>W1: abre o cartão
  W1->>A: GET /v1/me/badge
  A->>DB: grava hash do código
  A-->>W1: code → PNG com QR → baixa
  U->>W2: lê o QR ou digita
  W2->>A: POST /v1/sessions/badge
  A->>DB: conta pelo hash
  alt válido
    A->>DB: revoga sessão do aparelho · cria na conta
    A-->>W2: 200 → /
  else inválido
    A-->>W2: 400 invalid_badge_code
  end
```

---

## Ordem de execução

Feito: [002–009](../tasks/TSK-001-conta-simplificada/README.md) (API) e 010–015 (web, desenho anterior).

| TSK | Entrega | Após | Min | Aceite |
|-----|---------|------|-----|--------|
| [017](../tasks/TSK-001-conta-simplificada/TSK-017-api-nome-f04/README.md) | `PATCH /v1/me` | 009 | 15 | BDD F04 |
| [018](../tasks/TSK-001-conta-simplificada/TSK-018-api-cracha-f06-f07/README.md) | código do crachá + sessão por crachá | 009 | 50 | BDD F07 |
| [019](../tasks/TSK-001-conta-simplificada/TSK-019-web-entrada-f01/README.md) | base hi-fi · F01 · rotas e menu | 015 | 45 | entra sem toque |
| [020](../tasks/TSK-001-conta-simplificada/TSK-020-web-configuracoes-f02-f04/README.md) | F02 · F03 · F04 | 019 | 40 | nome e foto |
| [021](../tasks/TSK-001-conta-simplificada/TSK-021-web-tema-f05/README.md) | F05 tema | 019 | 20 | persiste sem piscar |
| [022](../tasks/TSK-001-conta-simplificada/TSK-022-web-cracha-f06-f07/README.md) | F06 · F07 | 019 | 55 | baixar e entrar |
| [023](../tasks/TSK-001-conta-simplificada/TSK-023-web-sair-f08/README.md) | F08 | 019 | 15 | D29 |
| [016](../tasks/TSK-001-conta-simplificada/TSK-016-e2e-integracao-ci/README.md) | e2e web + API + CI | 017 · 018 · 020 · 021 · 022 · 023 | 50 | verde sem doubles |

API (017, 018) roda **em paralelo** à web, com MSW. Restante: caminho crítico 150 min · esforço 290 min.

---

## BDDs (aceite)

Fonte até existir `docs/bdd.md`. Os cenários de API de F01–F03 e F08 já estão em `api/test/bdd/`.

### API (TSK-017 · 018)

```gherkin
Cenário: F04 salvar e limpar o nome
  Dado Bearer válido
  Quando PATCH /v1/me com "  Lara  " e depois com ""
  Então displayName "Lara" e depois null

Cenário: F04 nome recusado
  Dado Bearer válido
  Quando envio 31 caracteres ou o campo handle
  Então 400 validation_error

Cenário: F06 código estável
  Dado Bearer válido
  Quando GET /v1/me/badge duas vezes
  Então o mesmo código e nenhum texto do código no banco

Cenário: F07 outro aparelho entra
  Dado o código da conta A e um clientUuid vinculado à conta B
  Quando POST /v1/sessions/badge
  Então 200 com a conta A e o mesmo clientUuid passa a abrir a conta A

Cenário: F07 código inválido
  Quando envio um código inexistente ou de conta excluída
  Então 400 invalid_badge_code

Cenário: F07 conta desativada
  Dado o código de uma conta desativada
  Quando envio com reactivate=false e depois true
  Então 403 account_deactivated e depois 200

Cenário: F07 tentativas demais
  Quando passo de 5 tentativas em 1 min
  Então 429 rate_limited
```

### Web + API (TSK-016)

```gherkin
Cenário: primeira abertura
  Dado um navegador sem dados
  Quando abro /
  Então vejo "Você já está dentro." e chego à tela inicial sem tocar

Cenário: nome e foto
  Dado Configurações abertas
  Quando altero o nome e salvo uma foto
  Então os dois aparecem no card e continuam após recarregar

Cenário: tema
  Quando escolho Claro e recarrego
  Então o app abre claro

Cenário: cartão em outro aparelho
  Dado o cartão baixado no aparelho A
  E o aparelho B em "saiu"
  Quando B digita o código do cartão
  Então B vê o nome e a foto de A

Cenário: sair e entrar
  Quando confirmo "Sair deste aparelho" e toco em "Entrar"
  Então volto à mesma conta

Cenário: desativar e reativar
  Quando desativo e toco em "Entrar"
  Então sou perguntado se quero reativar
  E cancelar me mantém fora

Cenário: excluir
  Quando excluo e toco em "Entrar"
  Então entro em uma conta nova e o cartão antigo não funciona

Cenário: saída em outra aba
  Dado duas abas abertas
  Quando saio em uma
  Então a outra mostra "Entrar"
```

---

## Critério de pronto

1. Do zero, os comandos de [Rodar](#rodar-lab) sobem PG, MinIO, API e web
2. F01–F08 na web contra a API real, iguais ao hi-fi do EP01 em mobile e desktop, nos dois temas, salvo D18–D29
3. Estados de loading, vazio e erro em todas as telas; erro decidido por `error.code`
4. `typecheck` · `lint` · `test` · `build` verdes; BDD e2e e Playwright verdes no CI, sem doubles
5. `clientUuid`, JWT e código do crachá fora de URL e log
6. Docs de backend e [`components.md`](../docs/components.md) atualizados pelas tasks

## Viabilidade e riscos

**Viável** com a stack atual: uma migration, três rotas e duas dependências na web.

| Risco | Tratamento |
|-------|------------|
| Quem copia o cartão entra na conta, e não há tela para trocar o código | Aviso no download (“não compartilhe”); `badge_version` permite invalidar; desenhar “gerar novo cartão” antes de abrir ao público |
| `BADGE_SECRET` vazado ou trocado | Fora do repositório; trocar invalida todos os cartões |
| XSS lê `clientUuid` ou o código | Sem script de terceiro; CSP na publicação |
| Perda do `clientUuid` sem cartão baixado | Sem recuperação até o EP21 |
| Câmera exige HTTPS ou localhost | Campo de código como alternativa |
| Imagem MinIO de terceiro | Digest fixo; porta `ObjectStorage` |
| Retenção de IP/UA | Confirmar prazo com jurídico |

**Publicação (fora do EP01):** HTTPS · fallback para `index.html` · `WEB_ORIGIN` · `S3_PUBLIC_ENDPOINT` · `TRUST_PROXY` · segredos fora do repositório.

## Rollback

`git revert` do commit desta revisão (volta ao plano anterior ao hi-fi e remove as tasks 017…023).
