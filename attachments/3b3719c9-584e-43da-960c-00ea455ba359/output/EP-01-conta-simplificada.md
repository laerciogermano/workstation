# Plano de implementação — EP01 Conta simplificada (front + backend)

## Controle

- Data base: 2026-11-29.
- Objetivo: entregar F01 a F08 (Configurações) na web e na API.
- Telas: [hi-fi](../docs/prototipo-hifi/index.html)`?ep=EP01` · [wireframe](../docs/wireframes/completo.html)#ep01.
- Requisitos: [requisitos](../docs/requisitos.md).
- Tasks: [`7.tasks.md`](../7.tasks.md) · [`tasks/`](../tasks/README.md).
- Documento único: [`clozzy-ep01.html`](../docs/ep01/clozzy-ep01.html).

### Precedência

- Telas, textos e visual: siga o hi-fi filtrado no EP01.
- Stack, contratos, dados e código: siga este plano.
- Este plano prevalece sobre `docs/backend/`, `docs/frontend/`, `docs/components.md` e `tasks/`.
- Esses documentos ainda descrevem o padrão antigo (`clientUuid`, MinIO, Nest 11, envelope de erro).
- Onde o hi-fi e uma [decisão](#decisões) divergem, siga a decisão.

## Situação

- API atual: TSK-002 a 009 prontas no padrão antigo. Faltam nome (017) e crachá (018).
- Web atual: TSK-010 a 015 no desenho anterior ao hi-fi, com API simulada.
- Design system React: pronto.
- Integração e CI: faltam (016).

## Escopo

- **F01** · `EntryScreen` (gate) · `POST /v1/sessions` · TSK-019.
- **F02** · `SettingsScreen` `/conta` · `GET` e `PATCH /v1/me` · TSK-020.
- **F03** · `AvatarScreen` `/conta/foto` · `POST` e `DELETE /v1/me/avatar` · TSK-020.
- **F04** · `NameScreen` `/conta/nome` · `PATCH /v1/me` · TSK-017 e 020.
- **F05** · `ThemeScreen` `/conta/tema` · sem API · TSK-021.
- **F06** · `BadgeScreen` `/conta/cracha` · `GET /v1/me` e `GET /v1/me/badge` · TSK-018 e 022.
- **F07** · `BadgeSignInScreen` `/entrar/cracha` · `POST /v1/sessions/badge` · TSK-018 e 022.
- **F08** · `AccountLifecycleScreen` `/conta/sair` · `DELETE /v1/sessions/current`, `POST /v1/me/deactivate`, `DELETE /v1/me` · TSK-023.
- **Fora:** notificações (EP05), compartilhar (EP15), stories (EP17), e-mail, senha, termos e `@handle` (EP21), cidade no cartão, troca do código do crachá, Redis, filas, app nativo, PWA e publicação em servidor.

## Stack

### Web

- Runtime: Node.js 26 LTS e npm 12.
- Linguagem: TypeScript 6.0. Não use 7.0: o `typescript-eslint` ainda não suporta.
- Interface: React 19.3.
- Rotas: React Router 8 (modo dados).
- Dados do servidor: TanStack Query 5.
- Build: Vite 8 e `@vitejs/plugin-react` 6.
- Estilo: CSS Modules com tokens.
- Testes: Vitest 5, Testing Library 16 e MSW 3.
- E2E: Playwright 1.65.
- Lint: ESLint 10, `typescript-eslint` 8 e `eslint-plugin-react-hooks` 7.
- QR: `qrcode-generator` 2 (gerar) e `barcode-detector` 3 (ler).

### API

- Runtime: Node.js 26 LTS.
- Linguagem: TypeScript 6.0.
- Framework: NestJS 12 em ESM.
- Estilo: monólito modular, REST `/v1`.
- Validação: `class-validator` e `class-transformer`.
- Autenticação: `@nestjs/jwt`, sem Passport.
- ORM: TypeORM 1.1, `@nestjs/typeorm` 12 e `pg` 8.
- Arquivos: AWS SDK 3 (S3).
- Imagem: `sharp`.
- Proteção: `helmet` 8 e `@nestjs/throttler` 6.
- Logs: `nestjs-pino` 5 e `pino` 10.
- Contrato: `@nestjs/swagger` 12.
- Testes: Vitest 5 e `supertest` 7.

### Dados e infra

- Banco: PostgreSQL 18, schema `clozzy`.
- Armazenamento: privado, compatível com S3. Produto do lab: ver [D4](#decisões).
- Lab: Docker Compose.
- CI: GitHub Actions.

## Ajustes de padrão

- Cada item mostra o que estava fora do padrão e o ajuste adotado.

### Sessão e segurança

- **A-01 Credencial.** Antes: UUID no `localStorage` e JWT no `sessionStorage`. Agora: dois JWT. O token de acesso fica só em memória. O token do aparelho fica em `localStorage`. Nenhum cookie. Motivo: decisão do projeto.
- **A-02 Token de sessão.** Antes: JWT com consulta ao banco em cada chamada. Agora: o mesmo princípio, com validade de 15 min, claim `typ` e algoritmo fixo. A consulta ao banco mantém a revogação imediata.
- **A-03 Origem.** Antes: web e API em origens diferentes, com CORS. Agora: mesma origem, com proxy `/v1`. Motivo: menos superfície.
- **A-04 CSRF.** A API não usa cookie. A credencial vai só no cabeçalho `Authorization`. Não há guard de CSRF.
- **A-05 Limite de chamadas.** Antes: só nas sessões. Agora: limite global e limites menores nas entradas.

### Contratos

- **A-06 Contrato.** Antes: erro em envelope próprio. Agora: o corpo é o payload da rota, sem envelope, na entrada e na saída. O erro segue a RFC 9457 (`application/problem+json`), com `code`. `title` em inglês.
- **A-07 GET com escrita.** Antes: `GET /v1/me/badge` gravava o hash. Agora: o hash nasce com a conta.
- **A-08 Saúde.** Antes: `/health` fixo. Agora: `/health/live` e `/health/ready` (banco e armazenamento).

### Versões e dependências

- **A-09** Node 22 (manutenção) passa a Node 26 (LTS ativo).
- **A-10** NestJS 11 passa a 12 (ESM). Jest passa a Vitest.
- **A-11** TypeORM 0.3 (legado) passa a 1.1.
- **A-12** PostgreSQL 16 passa a 18. `uuidv7()` nativo remove a biblioteca `uuid`.
- **A-13** Vite 6 passa a 8. React Router 7 passa a 8. Vitest 4 passa a 5. MSW 2 passa a 3. ESLint 9 passa a 10.
- **A-14** `jsqr` (sem versão desde 2021) passa a `barcode-detector`.
- **A-15** MinIO: o repositório da edição comunitária foi arquivado em 2026. Substituto a escolher.
- **A-16** npm 12: scripts de instalação bloqueados por padrão e idade mínima de versão.

### Não adotado no EP01

- React Compiler, Zod com Standard Schema, oxlint, OpenTelemetry, `@nestjs/terminus`, Testcontainers e PostgreSQL 19 (lançado em 2026-11-19).
- Motivo: cada item soma uma tecnologia ou ainda é muito novo. Reavalie no próximo épico.

## Arquitetura

```mermaid
flowchart LR
  B(["Navegador"]) -->|"mesma origem"| W["Web :5173<br/>React 19 · Vite 8"]
  W -->|"proxy /v1 · Bearer JWT"| A["API :3000<br/>NestJS 12"]
  A --> P[("PostgreSQL 18<br/>schema clozzy")]
  A -->|"S3: put · delete · assina"| M[("Armazenamento S3 :9000<br/>bucket privado")]
  B -->|"GET assinado (1 h) · CORS"| M
```

- Dependência em uma só direção: Sessions → Accounts → Media → Storage.
- Sessions e Accounts usam Auth. Auth lê as entidades e não importa módulo de domínio.

## Como utilizar

### Rodar no lab

```bash
cd clozzy/api && cp .env.example .env
echo "BADGE_SECRET=$(openssl rand -base64 32)" >> .env
echo "JWT_SECRET=$(openssl rand -base64 32)" >> .env
docker compose up -d                                  # postgres · armazenamento S3
npm ci && npm run migration:run && npm run start:dev  # http://localhost:3000

cd clozzy/web && npm ci && npm run dev                # http://localhost:5173 (proxy /v1)
```

- No lab, use Chrome ou Firefox em `localhost`.

### API

```http
### F01 — entrar (deviceToken e reactivate opcionais)
POST http://localhost:5173/v1/sessions
Content-Type: application/json

{ "deviceToken": "<deviceToken>", "reactivate": false }
# → 200 { account, session, created, accessToken, deviceToken } · 403 account_deactivated

### F02 / F06
GET http://localhost:5173/v1/me
Authorization: Bearer <accessToken>
# → 200 Account { id, handle, displayName, status, avatar, createdAt }

### F02 / F04 — nome
PATCH http://localhost:5173/v1/me
Authorization: Bearer <accessToken>
Content-Type: application/json

{ "displayName": "Lara" }
# → 200 Account · "" ou null grava null; a tela mostra "Sem nome"

### F03
POST http://localhost:5173/v1/me/avatar
Authorization: Bearer <accessToken>
Content-Type: multipart/form-data; boundary=cz

--cz
Content-Disposition: form-data; name="file"; filename="avatar.jpg"
Content-Type: image/jpeg

< ./avatar.jpg
--cz--
# → 200 Account (avatar.url assinada)

DELETE http://localhost:5173/v1/me/avatar
Authorization: Bearer <accessToken>
# → 200 Account (avatar: null)

### F06 — código do cartão
GET http://localhost:5173/v1/me/badge
Authorization: Bearer <accessToken>
# → 200 { code } · Cache-Control: no-store

### F07 — entrar com crachá
POST http://localhost:5173/v1/sessions/badge
Content-Type: application/json

{ "code": "7K3M-9QXT-2HFD-W8NB", "deviceToken": "<deviceToken>" }
# → 200 igual ao POST /sessions · 400 invalid_badge_code · 403 account_deactivated

### F08
DELETE http://localhost:5173/v1/sessions/current
Authorization: Bearer <accessToken>
# → 204

POST http://localhost:5173/v1/me/deactivate
Authorization: Bearer <accessToken>
# → 204

DELETE http://localhost:5173/v1/me
Authorization: Bearer <accessToken>
# → 204
```

### Web (métodos públicos)

```ts
import { ensureSession, signIn, signInWithBadge, endLocalSession } from '@/shared/auth/session'
import { meQuery, badgeQuery } from '@/features/account/queries'
import { useUpdateName, useUploadAvatar, useRemoveAvatar, useAccountActions } from '@/features/account/mutations'
import { renderBadge } from '@/features/account/badge'
import { useTheme } from '@/shared/theme/theme'

await ensureSession()                          // SessionResponse | null (saiu)
await signIn({ reactivate: false })            // "Entrar"
await signInWithBadge({ code })                // zera o cache
endLocalSession()                              // marca "saiu"

const me = useQuery(meQuery())                 // ['me']
useUpdateName().mutate('Lara')
useUploadAvatar().mutate(file)
useRemoveAvatar().mutate()
const badge = useQuery(badgeQuery())           // ['badge'], gcTime 0
await renderBadge(me.data, badge.data.code)    // PNG com QR
const { theme, setTheme } = useTheme()         // 'preto' | 'branco-preto'
```

- No fio, o corpo é o payload, sem envelope. `apiFetch` envia `Authorization: Bearer`.

## Árvore de arquivos

- Mostra o que muda no código atual: `+` criar · `~` alterar · `−` remover.
- A árvore completa está no [documento único](../docs/ep01/clozzy-ep01.html).

```text
.github/workflows/clozzy.yml                       +  TSK-016

clozzy/api/
├── .env.example · .npmrc · docker-compose.yml     ~  +
├── package.json · tsconfig.json                   ~  ESM · versões
├── vitest.config.ts                               +  − test/jest-e2e.json
├── src/
│   ├── auth/token.service.ts (+ spec) · session.guard.ts   +  JWT
│   ├── auth/badge-code.ts (+ spec)                +
│   ├── auth/jwt.strategy* · client-uuid.hash* · secret-token.ts · session-cookie.ts   −
│   ├── common/problem.filter.ts                   +  − error.filter.ts · csrf.guard.ts
│   ├── common/envelope.interceptor.ts · empty-meta.dto.ts   −
│   ├── common/health.controller.ts                ~  live · ready
│   ├── sessions/                                  ~  controller · service · dto/badge-session.dto +
│   ├── accounts/                                  ~  me.controller · service · entities · dto/update-me.dto +
│   └── database/migrations/*-ep01-sessao-cracha.ts  +
└── test/bdd/                                      +  f04-nome · f07-cracha

clozzy/web/
├── vite.config.ts · index.html · .env.example     ~  proxy /v1
├── playwright.config.ts · e2e/ep-01-conta.spec.ts +
└── src/
    ├── app/SessionBootstrap · AppShell · routes · queryClient      ~
    ├── app/HomePlaceholder.tsx · RouteError.tsx   +
    ├── features/account/queries.ts · mutations.ts +  − api.ts
    ├── features/account/Entry · Settings · Name · Theme · BadgeSignIn (Screen)  +
    ├── features/account/Avatar · Badge · AccountLifecycle (Screen)  ~
    ├── features/account/AccountHub · SessionScreen · legacy/        −
    ├── shared/auth/session.ts · stores.ts         ~  JWT: acesso em memória
    ├── shared/api/client.ts · http.ts · types.ts  ~  Bearer · sem envelope
    └── shared/theme · shared/ui                   ~
```

## Decisões

- **D1** Direção única entre módulos. `AvatarController` fica em `accounts/`. Desativar e excluir revogam sessões na transação do `AccountsService`.
- **D2** Implemente Storage antes de sessões e avatar.
- **D3** Web e API usam a mesma origem. No lab, o Vite faz proxy de `/v1`. A API não habilita CORS.
- **D4** O armazenamento do lab é aberto. Candidatos: SeaweedFS, Garage e RustFS. Escolha na tarefa A2 com teste de URL assinada, CORS de `GET` e criação do bucket. Até escolher, mantenha a imagem MinIO fixada por digest: `cgr.dev/chainguard/minio@sha256:37919418497f2f8ac6ef5c18760fcd01d1c8f2d17d36723fae0cb2fae67d8093`.
- **D5** Assine a URL com `S3_PUBLIC_ENDPOINT`.
- **D6** Limites por minuto e por IP: 100 no geral, 10 em `POST /sessions`, 5 em `POST /sessions/badge`.
- **D7** O banco gera `public_id` com `uuidv7()`.
- **D8** Erros fora do contrato (404, 500) usam o mesmo formato RFC 9457. A web mostra mensagem genérica. O `title` vem em inglês.
- **D9** Foto: grave o objeto, faça a transação e apague o antigo. Se a transação falhar, apague o novo.
- **D10** Reativar: `signIn({ reactivate })` não reaproveita chamada pendente. Se falhar ou cancelar, `endLocalSession()`.
- **D11** `403 account_deactivated` no meio da sessão: limpe `['session']` e volte à entrada com reativar.
- **D12** F08 na mesma aba: após `204`, `endLocalSession()`, descarte o token de acesso, `['session'] = null` e remova as demais consultas.
- **D13** O envio da foto mostra só o estado de carga.
- **D14** Gere o PNG do cartão ao abrir F06, após `document.fonts.ready`. O toque só baixa.
- **D15** A URL da foto vence em 1 h. Em `onError`, invalide `['me']` uma vez por URL.
- **D16** F01 não tem botão. Mostre símbolo e “Você já está dentro.”. Conta nova fica 1,8 s (um toque adianta). Conta existente segue direto.
- **D17** F01 vai para `/`. No EP01, `/` é `HomePlaceholder` com o botão Configurações.
- **D18** O estado “saiu” usa o visual de F01, com **Entrar** e **Entrar com crachá**.
- **D19** Celular: sem menu; F02 tem a seta para `/`. Desktop (≥ 768 px): menu lateral com Início e Configurações.
- **D20** Nome: o campo do cartão em F02 salva ao sair ou com Enter. F04 salva no botão e volta. Apare espaços, máximo 30, vazio vira `null`.
- **D21** A cidade do hi-fi não entra: não há fonte do dado.
- **D22** Cartão: `handle ?? '@voce'`, “conta ativa · `<8 últimos de Account.id>`”, QR e só **Baixar cartão**.
- **D23** Código do crachá: 16 caracteres Crockford base32 (80 bits), por HMAC de `BADGE_SECRET` com `Account.id` e versão. O banco guarda só o SHA-256, gravado na criação da conta. O QR contém só o código.
- **D24** Entrar com crachá liga o aparelho à conta do código e emite um token do aparelho com `did` novo. A conta anterior não é apagada.
- **D25** Código digitado: aceite sem hífen e em minúsculas (`O→0`, `I/L→1`).
- **D26** Leitura do QR: `getUserMedia` e `barcode-detector`, com o `.wasm` servido pela própria web. Sem câmera ou permissão, abra o campo de código.
- **D27** Tema: `localStorage['clozzy.tema']`; aplique `data-tema` antes de desenhar; atualize `theme-color`.
- **D28** Tema claro em `tokens.css`: superfície `#FFF`, superfície 2 `#F2F2F2`, chip `#E9E9E9`, linha `#E0E0E0`, apoio `#666`, título `#000`, texto `#1A1A1A`, botão `#000`/`#FFF`.
- **D29** F08: mostre “Vai sair deste aparelho?” e “Ao tocar em entrar, você volta para esta mesma conta.”. Sair age direto. Desativar e excluir pedem confirmação.
- **D30** Token de acesso: JWT com `sub` (conta), `sid` (sessão), `typ: "access"`, `iat` e `exp` de 15 min. A web guarda o token só em memória e envia em `Authorization: Bearer`.
- **D31** Token do aparelho: JWT com `sub`, `did` (aparelho), `typ: "device"`, `iat` e `exp` de 400 dias. A web guarda em `localStorage['clozzy.deviceToken']` e envia só no corpo das rotas de sessão.
- **D32** Assine com HS256 e `JWT_SECRET`. Na verificação, fixe o algoritmo e confira assinatura, `exp` e `typ`.
- **D33** Cada entrada emite os dois tokens de novo. A sessão do servidor vence em 30 dias.
- **D34** A web abre sessão dentro de `navigator.locks`, para duas abas não criarem duas contas.
- **D35** “Saiu” é um marcador em `localStorage['clozzy.signedOut']`. Sair mantém o token do aparelho. Excluir apaga o token. Se o navegador apagar o marcador e mantiver o token, a próxima entrada abre a mesma conta.
- **D36** A API não usa cookie. Em cada chamada com sessão, o guard confere no banco o `sid`: sessão não revogada, não vencida e conta `active`.

### Ambiente

- `PORT` (api): `3000`.
- `DATABASE_URL` (api): PostgreSQL do compose.
- `BADGE_SECRET` (api): aleatório com 32 bytes ou mais, fora do Git.
- `JWT_SECRET` (api): aleatório com 32 bytes ou mais, fora do Git. Diferente do `BADGE_SECRET`.
- `JWT_ACCESS_TTL` e `JWT_DEVICE_TTL` (api): `15m` e `400d`.
- `WEB_ORIGIN` (api): `http://localhost:5173`. Vale para o CORS do armazenamento.
- `S3_ENDPOINT` e `S3_PUBLIC_ENDPOINT` (api): `http://localhost:9000`.
- `S3_BUCKET`, `S3_ACCESS_KEY` e `S3_SECRET_KEY` (api): credenciais do armazenamento.
- `GLOBAL_RATE_LIMIT`, `SESSIONS_RATE_LIMIT`, `BADGE_RATE_LIMIT` (api): `100`, `10`, `5`.
- `TRUST_PROXY` (api): `false` no lab; número de proxies na publicação.
- `LOG_LEVEL` (api): `info`.
- Removida: `VITE_API_BASE_URL`.

## Contratos

- Base `/v1`, JSON, IDs públicos em UUID.
- Sessão válida: JWT de acesso íntegro e não vencido, sessão não revogada e não vencida, conta `active`.
- Autenticação: `Authorization: Bearer <accessToken>`.

### Rotas

- `POST /v1/sessions` · sem sessão · `{ deviceToken?, reactivate? }` · `200 SessionResponse` · `403 account_deactivated` · `429`.
- `POST /v1/sessions/badge` · sem sessão · `{ code, deviceToken?, reactivate? }` · `200 SessionResponse` com `created: false` · `400 invalid_badge_code` · `403` · `429`.
- `DELETE /v1/sessions/current` · sessão · sem corpo · `204` · revoga a sessão.
- `GET /v1/me` · sessão · `200 Account`.
- `PATCH /v1/me` · sessão · `{ displayName: string | null }` · `200 Account` · `400 validation_error`.
- `POST /v1/me/avatar` · sessão · multipart `file` · `200 Account` · `400`, `413`, `415`.
- `DELETE /v1/me/avatar` · sessão · `200 Account` (idempotente).
- `GET /v1/me/badge` · sessão · `200 { code }` · `Cache-Control: no-store`.
- `POST /v1/me/deactivate` · sessão · sem corpo · `204`.
- `DELETE /v1/me` · sessão · sem corpo · `204` · desvincula o aparelho.
- `GET /health/live` e `GET /health/ready` · sem `/v1` · `200` ou `503`, ambos `{ status }`.

### Regras

- `POST /sessions` sem `deviceToken`, com token inválido, vencido ou desconhecido, ou de conta excluída: crie conta e sessão (`created: true`).
- Conta ativa: renove a sessão do aparelho ou crie outra sessão. Emita tokens novos.
- Conta desativada: exija `reactivate: true`.
- Sair e desativar mantêm o código do crachá. Excluir zera o hash do crachá.
- Entrar com crachá, em uma transação: ache a conta pelo hash, trave, revogue a sessão do `did` recebido e crie a nova.
- `PATCH /me`: recuse mais de 30 caracteres, caractere de controle e campo desconhecido.

### Formatos

- A entrada JSON e a resposta JSON não têm envelope: o corpo é o payload da rota.
- Campo, rota, `code` e `title` ficam em inglês.
- O cabeçalho `X-Request-Id` identifica cada resposta.
- `204` não tem corpo.
- Foto: multipart com o campo `file`. A resposta é `Account`.

```json
{
  "Account": {
    "id": "uuid", "handle": null, "displayName": null, "status": "active",
    "avatar": { "id": "uuid", "url": "https://…" }, "createdAt": "2026-11-28T19:00:00.000Z"
  },
  "CreateSessionRequest": { "deviceToken": "<jwt>", "reactivate": false },
  "UpdateNameRequest": { "displayName": "Lara" },
  "BadgeSessionRequest": { "code": "7K3M-9QXT-2HFD-W8NB", "deviceToken": "<jwt>", "reactivate": false },
  "SessionResponse": {
    "account": "Account",
    "session": { "id": "uuid", "createdAt": "…", "lastSeenAt": "…", "expiresAt": "…" },
    "created": true,
    "accessToken": "<jwt>",
    "deviceToken": "<jwt>"
  },
  "BadgeResponse": { "code": "7K3M-9QXT-2HFD-W8NB" }
}
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/problem+json
X-Request-Id: 019c2a7e-4b1d-7c3a-8f21-6d0e9b4a12c8

{ "type": "about:blank", "title": "Unauthorized", "status": 401, "code": "unauthorized" }
```

### Códigos de erro

- O corpo é o objeto do erro. `title` em inglês.
- `400 validation_error`: corpo ou arquivo inválido. Campos em `errors`.
- `400 invalid_badge_code`: código inexistente ou de conta excluída.
- `401 unauthorized`: token ausente, inválido ou vencido, ou sem sessão válida.
- `403 account_deactivated`: entrada em conta desativada.
- `404 not_found` e `500 internal_error`: mensagem genérica na web.
- `413 payload_too_large` e `415 unsupported_media_type`: foto.
- `429 rate_limited`: limite excedido.

## Classes

```mermaid
classDiagram
  direction LR
  class SessionsController {
    +create(dto, req)
    +createFromBadge(dto, req)
    +revokeCurrent(auth)
  }
  class SessionsService {
    +openSession(deviceToken, reactivate, meta)
    +openByBadge(deviceToken, code, reactivate, meta)
    +revoke(sessionId)
  }
  class SessionGuard {
    +canActivate(context)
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
  class TokenService {
    +signAccess(accountId, sessionId)
    +signDevice(accountId, deviceId)
    +verify(token, typ)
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
  class ObjectStorage {
    <<port>>
    +put(key, body, mime)
    +delete(key)
    +signedGetUrl(key, ttlSec)
  }
  class S3Adapter

  SessionsController --> SessionsService
  SessionsService --> TokenService
  SessionGuard --> TokenService
  SessionsService --> BadgeCodeService
  SessionsService --> AccountsService
  MeController --> AccountsService
  AvatarController --> AccountsService
  AccountsService --> BadgeCodeService
  AccountsService --> MediaService
  MediaService --> ObjectStorage
  S3Adapter ..|> ObjectStorage
```

- `TokenService`, `BadgeCodeService` e os guards ficam em `auth/` e `common/`.
- Web: tela → consultas e mutações de `features/account` → `apiFetch`.
- `shared/ui` não conhece API nem sessão.

## Modelos

- Tabelas: `accounts`, `sessions` e `media_assets`.
- Crachá não tem tabela.
- `localStorage`: `clozzy.deviceToken`, `clozzy.signedOut` e `clozzy.tema`.
- Memória da web: token de acesso. Nenhum cookie.
- Cache Query: `['session']`, `['me']` e `['badge']`.

### Dicionário

- **accounts**: conta criada na primeira entrada do aparelho.
  - `id` bigint, chave interna. Não sai na API.
  - `public_id` uuid, identificador público (`uuidv7()`).
  - `handle` text nulo. A web mostra `@voce` quando nulo.
  - `display_name` text nulo, até 30 caracteres.
  - `avatar_asset_id` bigint nulo, foto atual.
  - `status` text: `active`, `deactivated` ou `deleted`.
  - `badge_version` int e `badge_code_hash` bytea: crachá.
  - `created_at`, `updated_at` e `deleted_at`.
- **sessions**: sessão de um aparelho.
  - `public_id` uuid.
  - `account_id` bigint, conta dona.
  - `device_id` uuid nulo, o claim `did`. Nulo quando a conta é excluída.
  - `user_agent` e `ip`: auditoria, com prazo de retenção.
  - `created_at`, `last_seen_at`, `expires_at` e `revoked_at`.
- **media_assets**: metadados da foto. O binário fica no armazenamento S3.
  - `public_id`, `account_id`, `kind` (`avatar`), `storage_key`, `mime_type`, `byte_size`, `created_at` e `deleted_at`.

### DDL

```sql
create table accounts (
  id bigint generated always as identity primary key,
  public_id uuid not null unique default uuidv7(),
  handle text check (handle is null or handle ~ '^[a-z0-9_]{3,30}$'),
  display_name text check (char_length(display_name) <= 30),
  avatar_asset_id bigint,
  status text not null default 'active' check (status in ('active', 'deactivated', 'deleted')),
  badge_version int not null default 1,
  badge_code_hash bytea,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create unique index accounts_handle_active_uidx on accounts (lower(handle)) where deleted_at is null and handle is not null;
create unique index accounts_badge_code_uidx on accounts (badge_code_hash) where badge_code_hash is not null;

create table sessions (
  id bigint generated always as identity primary key,
  public_id uuid not null unique default uuidv7(),
  account_id bigint not null references accounts (id) on delete cascade,
  device_id uuid,
  user_agent text,
  ip inet,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz
);
create index sessions_account_id_idx on sessions (account_id);
create unique index sessions_device_active_uidx on sessions (device_id) where revoked_at is null;
create index sessions_device_idx on sessions (device_id, id desc);

create table media_assets (
  id bigint generated always as identity primary key,
  public_id uuid not null unique default uuidv7(),
  account_id bigint not null references accounts (id) on delete cascade,
  kind text not null check (kind in ('avatar')),
  storage_key text not null,
  mime_type text not null,
  byte_size bigint not null check (byte_size > 0),
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index media_assets_account_id_idx on media_assets (account_id);

alter table accounts add constraint accounts_avatar_asset_id_fkey
  foreign key (avatar_asset_id) references media_assets (id) on delete set null;
create index accounts_avatar_asset_id_idx on accounts (avatar_asset_id);
```

### Consultas críticas

- Entrada pelo aparelho: `sessions_device_idx`.
- Sessão de cada chamada: índice único de `public_id` (claim `sid`).
- Entrada por crachá: `accounts_badge_code_uidx`.
- Sessões da conta: `sessions_account_id_idx`.
- Fotos da conta: `media_assets_account_id_idx`.

## Sequências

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
    S->>A: POST /v1/sessions { deviceToken? } (dentro de navigator.locks)
    alt 200
      A-->>S: SessionResponse (accessToken · deviceToken)
      G-->>U: / (conta nova: após 1,8 s ou toque)
    else 403 account_deactivated
      G-->>U: ConfirmSheet reativar
    end
  end
  Note over S,A: 401 em rota com sessão → ensureSession() → repete 1 vez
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
  A-->>W1: { code } → PNG com QR → baixa
  U->>W2: lê o QR ou digita
  W2->>A: POST /v1/sessions/badge { code, deviceToken? }
  A->>DB: conta pelo hash (trava)
  alt válido
    A->>DB: revoga a sessão do aparelho · cria na conta
    A-->>W2: 200 tokens novos → /
  else inválido
    A-->>W2: 400 invalid_badge_code
  end
```

- As demais sequências estão no [documento único](../docs/ep01/clozzy-ep01.html).

## Ordem de execução

- Faça na ordem. Cada item só começa depois dos itens em “após”.
- **A1** · Atualizar a base: Node 26, npm 12, versões da stack, ESM e Vitest na API, lint e testes verdes · após: nada · 90 min.
- **A2** · Dados e infra: PostgreSQL 18, migration nova, escolha do armazenamento (D4) · após A1 · 60 min.
- **A3** · API: JWT, guard de sessão, erros RFC 9457, saúde e limites (D30 a D36) · após A2 · 90 min.
- [017](../tasks/TSK-001-conta-simplificada/TSK-017-api-nome-f04/README.md) · `PATCH /v1/me` · após A3 · 15 min · BDD F04.
- [018](../tasks/TSK-001-conta-simplificada/TSK-018-api-cracha-f06-f07/README.md) · crachá e sessão por crachá · após A3 · 50 min · BDD F07.
- [019](../tasks/TSK-001-conta-simplificada/TSK-019-web-entrada-f01/README.md) · base hi-fi, cliente com Bearer, F01, rotas, erro de rota e menu · após A1 · 60 min · entra sem toque.
- [020](../tasks/TSK-001-conta-simplificada/TSK-020-web-configuracoes-f02-f04/README.md) · F02, F03 e F04 · após 019 · 40 min · nome e foto.
- [021](../tasks/TSK-001-conta-simplificada/TSK-021-web-tema-f05/README.md) · F05 · após 019 · 20 min · persiste sem piscar.
- [022](../tasks/TSK-001-conta-simplificada/TSK-022-web-cracha-f06-f07/README.md) · F06 e F07 · após 019 · 55 min · baixar e entrar.
- [023](../tasks/TSK-001-conta-simplificada/TSK-023-web-sair-f08/README.md) · F08 · após 019 · 15 min · D29.
- [016](../tasks/TSK-001-conta-simplificada/TSK-016-e2e-integracao-ci/README.md) · e2e web e API reais, CI · após 017, 018, 020 a 023 · 60 min · verde sem simulação.
- A API (A2 a 018) pode correr em paralelo com a web (019 a 023), com MSW.
- Os READMEs das tasks citam o padrão antigo. Este plano prevalece.

## BDDs (aceite)

### API

```gherkin
Cenário: F01 primeira entrada emite tokens
  Quando envio POST /v1/sessions sem deviceToken
  Então 200 com created=true e o cabeçalho X-Request-Id
  E recebo accessToken e deviceToken, sem cabeçalho Set-Cookie

Cenário: chamada sem token ou com token vencido
  Quando envio GET /v1/me sem Authorization ou com accessToken vencido
  Então 401 unauthorized

Cenário: token do aparelho não abre rota
  Dado um deviceToken válido
  Quando envio GET /v1/me com ele no Authorization
  Então 401 unauthorized

Cenário: sessão revogada
  Dado um accessToken dentro da validade
  Quando saio e envio GET /v1/me com ele
  Então 401 unauthorized

Cenário: F04 salvar e limpar o nome
  Dado uma sessão válida
  Quando PATCH /v1/me com "  Lara  " e depois com ""
  Então displayName "Lara" e depois null

Cenário: F04 nome recusado
  Dado uma sessão válida
  Quando envio 31 caracteres ou o campo handle
  Então 400 validation_error

Cenário: F06 código estável
  Dado uma sessão válida
  Quando GET /v1/me/badge duas vezes
  Então o mesmo código e nenhum texto do código no banco

Cenário: F07 outro aparelho entra
  Dado o código da conta A e um aparelho ligado à conta B
  Quando POST /v1/sessions/badge
  Então 200 com a conta A
  E o novo deviceToken abre a conta A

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

### Web com API

```gherkin
Cenário: primeira abertura
  Dado um navegador sem dados
  Quando abro /
  Então vejo "Você já está dentro." e chego à tela inicial sem tocar
  E o armazenamento do navegador tem o token do aparelho e não tem o token de acesso

Cenário: duas abas na primeira abertura
  Quando abro duas abas ao mesmo tempo
  Então as duas mostram a mesma conta

Cenário: nome e foto
  Dado Configurações abertas
  Quando altero o nome e salvo uma foto
  Então os dois aparecem no cartão e continuam após recarregar

Cenário: tema
  Quando escolho Claro e recarrego
  Então o app abre claro

Cenário: cartão em outro aparelho
  Dado o cartão baixado no aparelho A e o aparelho B em "saiu"
  Quando B digita o código do cartão
  Então B vê o nome e a foto de A

Cenário: sair e entrar
  Quando toco em "Sair deste aparelho" e depois em "Entrar"
  Então volto à mesma conta

Cenário: desativar e reativar
  Quando desativo e toco em "Entrar"
  Então o app pergunta se quero reativar
  E cancelar me mantém fora

Cenário: excluir
  Quando excluo e toco em "Entrar"
  Então entro em uma conta nova e o cartão antigo não funciona

Cenário: token de acesso vencido na web
  Dado o token de acesso vencido
  Quando uma tela chama a API
  Então a web abre nova sessão com o token do aparelho e repete a chamada uma vez

Cenário: saída em outra aba
  Dado duas abas abertas
  Quando saio em uma
  Então a outra mostra "Entrar"
```

## Boas práticas

- Siga estas regras em todo código do EP01.
- Vale só para as tecnologias da [Stack](#stack).
- Quebrar uma regra exige motivo escrito no commit.

### Escrita de código

- Escreva em inglês o código e o contrato: nome, comentário, arquivo, atributo, rota, campo, `code`, log e teste. Escreva textos de tela em português.
- Comente só o motivo. Não comente o que o código já diz.
- Dê um assunto a cada arquivo.
- Faça funções pequenas, com um nível de abstração.
- Retorne cedo. Evite `else` depois de `return`.
- Passe um objeto quando a função tiver mais de três parâmetros.
- Troque número e texto repetido por constante com nome.
- Apague código morto e código comentado.
- Não crie abstração antes do terceiro uso.
- Não capture erro sem tratar ou relançar.
- Use `async`/`await`. Rode em paralelo o que é independente (`Promise.all`).
- Não desligue regra de lint sem comentário com o motivo.

### Nomes

- Componente e classe: `PascalCase`.
- Função e variável: `camelCase`. Função começa com verbo.
- Booleano começa com `is`, `has` ou `can`.
- Constante global: `UPPER_SNAKE_CASE`.
- Hook: `useAlgo`.
- Arquivo de componente: igual ao componente (`ProfileCard.tsx`).
- Arquivo Nest: `assunto.tipo.ts` (`sessions.service.ts`).
- Tabela e coluna: `snake_case`; tabela no plural.

### TypeScript

- Mantenha `strict` e `noUncheckedIndexedAccess`.
- Ligue `verbatimModuleSyntax` e use `import type`.
- Não use `any`. Use `unknown` e estreite o tipo.
- Não use `!` nem `as` para calar o compilador.
- Prefira união de literais a `enum`.
- Modele estados exclusivos com união discriminada.
- Derive tipos (`Pick`, `Omit`, `ReturnType`) em vez de copiar.
- Use `satisfies` para conferir objeto de configuração.
- Na API em ESM, escreva a extensão `.js` nos imports relativos.
- Rode `tsc --noEmit` no CI: o Vite não confere tipos.

### Componentes React

- Escreva componentes como funções, com `type Props`. Não use `React.FC`.
- Exporte um componente por arquivo, com export nomeado.
- Separe tela e view: a tela liga dados; a view recebe tudo por props.
- Mantenha `shared/ui` sem API, sessão e regra de negócio.
- Prefira composição (`children`) a várias props booleanas.
- Declare variações com uma prop de união (`variant`).
- Nunca declare componente dentro de componente.
- Use elemento nativo: `button` para ação, `Link` para navegação.
- Estenda `ComponentProps<'button'>` e repasse os atributos.
- Passe `ref` como prop (React 19).
- Use `key` estável. Não use o índice em lista que muda.
- Trate carregamento, vazio, erro e sucesso em cada tela.
- Não use `useMemo`, `useCallback` ou `memo` sem medir o problema.
- Crie um CSS Module e um teste para cada componente com comportamento.

### Estado

- Dado do servidor: TanStack Query.
- Navegação: URL do React Router.
- Campo de formulário: `FormData` ou estado local.
- Estado de interface: `useState` no menor componente que precisa dele.
- Estado raro e global (marca, tema): contexto.
- Persistência no navegador: um módulo por chave. A única credencial gravada é o token do aparelho.
- Não copie dado do servidor para `useState`.
- Não guarde valor derivado. Calcule no render.
- Troque vários booleanos por um estado com nome (`'idle' | 'saving' | 'error'`).
- Atualize de forma imutável. Use a forma funcional quando depender do valor anterior.
- Reinicie estado com `key`, não com efeito.
- Use `useEffect` só para sincronizar com sistema externo, com limpeza.
- Trate evento do usuário no manipulador, não em efeito.
- Leia fonte externa com `useSyncExternalStore`.
- Não adicione biblioteca de estado global no EP01.

### TanStack Query

- Declare cada consulta com `queryOptions` em `features/<área>/queries.ts`.
- Não escreva chave solta no componente.
- Mantenha a direção de import: `shared` → `features` → `app`.
- Defina `staleTime` por consulta. `['me']`: menos que 1 h.
- Repasse o `signal` da `queryFn` ao `fetch`.
- Use `gcTime: 0` no código do crachá.
- Não repita chamada com erro `4xx`.
- Após mutação, grave a resposta com `setQueryData` ou invalide a chave.
- Ponha efeito de cache no `useMutation` e efeito de tela no `mutate`.
- Não faça atualização otimista em F08.
- Trate erro comum no `QueryCache` e no `MutationCache`.

### React Router

- Use `createBrowserRouter` e um único arquivo de rotas.
- Importe de `react-router`; `RouterProvider` de `react-router/dom`.
- Se o Vitest duplicar o pacote, corrija na configuração, não no código.
- Dê `ErrorBoundary` à rota raiz e crie rota para endereço desconhecido.
- Carregue cada tela com `lazy`.
- Use `Link` para navegar. Use `navigate` só após uma ação.
- Mude o `<title>` em cada tela.

### Estilo (CSS)

- Use CSS Modules e variáveis de `tokens.css`.
- Não escreva cor fora de `tokens.css`.
- Escreva primeiro o celular. Desktop a partir de 768 px.
- Mostre foco com `:focus-visible`.
- Respeite `prefers-reduced-motion`.
- Não use degradê. Não use `!important`.

### Acessibilidade

- Atenda WCAG 2.2 nível AA.
- Use contraste mínimo de 4,5:1 em texto.
- Faça alvo de toque com 44 px (mínimo da norma: 24 px).
- Dê nome acessível a todo controle.
- Ligue `label` a cada campo e o erro com `aria-describedby`.
- Anuncie retorno com `role="status"` e erro com `role="alert"`.
- Use `<dialog>` com `showModal()` para confirmação.
- Leve o foco ao título quando a tela mudar.
- Teste o fluxo só com teclado.

### Desempenho web

- Meta no percentil 75: LCP ≤ 2,5 s, INP ≤ 200 ms e CLS ≤ 0,1.
- Carregue as bibliotecas de QR só em F06 e F07 (`import()`).
- Importe ícones pelo nome.
- Declare largura e altura de imagem.
- Use fonte `woff2` com `font-display: swap`.
- Libere URL criada com `createObjectURL`.

### Segurança no navegador

- Guarde o token de acesso só em memória.
- Grave o token do aparelho só por `shared/auth`.
- Não coloque token ou código em URL ou log.
- Não use `dangerouslySetInnerHTML`.
- Não carregue script de terceiro. Sirva o `.wasm` pela própria web.
- Prepare CSP sem script em linha, com origem do armazenamento em `img-src` e `connect-src`.
- Restrinja a câmera com `Permissions-Policy: camera=(self)`.
- Pare as trilhas da câmera ao sair da tela.
- Trate variável `VITE_` como pública.

### NestJS

- Crie um módulo por assunto e exporte só o necessário.
- Controller: receba, valide e delegue. Sem regra e sem SQL.
- Service: regra e transação.
- Injete dependência pelo construtor.
- Fale com sistema externo por uma porta (`ObjectStorage`).
- Leia ambiente só pelo `ConfigService`, validado na subida.
- Não dependa da ordem dos hooks de ciclo de vida entre módulos.
- Ligue os hooks de encerramento (`enableShutdownHooks`).
- Aplique o guard de limite como global.
- Prefira exceção do Nest a resposta manual.

### Contratos REST e validação

- Mantenha `ValidationPipe` global com `whitelist`, `forbidNonWhitelisted` e `transform`.
- Crie um DTO de entrada por rota, com tipo e limite em cada campo.
- Responda com DTO. Nunca devolva entidade.
- Receba e responda JSON sem envelope: o corpo é o payload da rota.
- Escreva campo, rota, `code` e `title` em inglês.
- Não mude dado em `GET`.
- Use o status correto: `200`, `201`, `204`, `4xx`, `5xx`.
- Quebra de contrato exige nova versão (`/v2`).
- Limite o tamanho do corpo e do arquivo.
- Gere o OpenAPI com `@nestjs/swagger` e atualize os tipos da web na mesma entrega.

### Erros e logs

- Responda o erro em RFC 9457 (`application/problem+json`), com um `code` estável. Escreva `title` em inglês.
- Não devolva pilha, SQL nem mensagem de biblioteca.
- Registre `5xx` com pilha; não registre o corpo recebido.
- Escreva log em JSON com `pino`, nível por ambiente.
- Dê um identificador a cada chamada e devolva em `X-Request-Id`.
- Oculte `authorization`, `deviceToken`, `accessToken` e o código do crachá.
- Não registre dado pessoal. Use o identificador público.

### Segurança da API

- Assine e verifique JWT só no `TokenService`. Fixe o algoritmo.
- Gere UUID com `node:crypto`.
- Guarde no banco só o hash do código do crachá. Não guarde JWT.
- Não ponha dado pessoal no JWT.
- Confira revogação, vencimento e conta ativa em cada chamada.
- Emita tokens novos na entrada e na entrada por crachá.
- Mantenha `helmet` ligado.
- Configure `TRUST_PROXY` com o número real de proxies.
- Use segredo com 32 bytes ou mais, fora do Git.

### Imagem e armazenamento

- Confira o tipo pelo conteúdo, não pelo cabeçalho.
- Limite bytes na entrada e pixels no `sharp`.
- Corrija a orientação, remova metadados e salve WebP.
- Monte a chave com identificadores públicos. Nunca use o nome do arquivo.
- Mantenha o bucket privado e entregue por URL assinada curta.
- Libere CORS só de `GET` para a origem web.
- Apague o objeto antigo depois do commit e registre o órfão.

### TypeORM

- Mantenha `synchronize: false`.
- Mude o banco só por migration, com `up` e `down`.
- Não edite migration já publicada.
- Use `dataSource.transaction` e só o `manager` dela dentro do bloco.
- Trave a conta (`pessimistic_write`) antes de mudar o ciclo de vida.
- Filtre nulo com `IsNull()`: a versão 1 recusa `null` e `undefined` no `where`.
- Passe valor como parâmetro. Nunca concatene SQL.
- Declare relação explícita; sem `eager` e sem `lazy`.
- Em ESM, tipe relação com `Relation<T>`.
- Selecione só as colunas necessárias.

### PostgreSQL

- Use chave interna `identity` e chave pública `uuidv7()`.
- Use `timestamptz` para data e hora.
- Ponha a regra no banco: `not null`, `check`, `unique` e chave estrangeira.
- Indexe toda chave estrangeira.
- Use índice parcial para regra que vale só em linhas ativas.
- Confira consultas críticas com `explain analyze`.
- Guarde o mínimo de dado pessoal e defina prazo de retenção.
- Defina limite do pool e `statement_timeout`.
- Na publicação: usuário da aplicação sem DDL, TLS, backup e teste de restauração.

### Testes

- Teste comportamento, não implementação.
- Web: consulte por papel e nome (`getByRole`).
- Web: simule a rede com MSW e falhe em chamada não prevista.
- Web: crie um `QueryClient` por teste, sem repetição.
- API: use PostgreSQL e armazenamento reais no e2e.
- API: configure o Vitest para emitir metadados de decorator (confira o modelo ESM do `nest new`).
- API: envie `Authorization` nas chamadas com sessão.
- E2E: use localizador por papel e asserção com espera automática.
- E2E: não use espera fixa. Isole os dados de cada teste.
- E2E: rode em Chromium, Firefox e WebKit; guarde o trace da falha.
- Escreva um BDD para cada função F.

### Docker Compose

- Fixe a imagem por versão e digest. Nunca use `latest`.
- Dê `healthcheck` a cada serviço.
- Publique porta só em `127.0.0.1`.
- Guarde dados em volume nomeado.
- PostgreSQL 18: monte o volume em `/var/lib/postgresql`.
- Leia segredo do `.env`, fora do Git.

### CI (GitHub Actions)

- Rode na ordem: instalar, tipos, lint, testes, build e e2e.
- Declare `permissions` mínimas.
- Fixe cada action pelo SHA do commit.
- Use a versão de Node do projeto.
- Instale com `npm ci`.
- Rode `npm audit` e `npm audit signatures`.
- Cancele execução antiga do mesmo ramo.
- Não imprima segredo.

### Dependências (npm)

- Versione o `package-lock.json`.
- Configure `min-release-age=7` no `.npmrc` (dias).
- Libere script de instalação só por pacote (`npm approve-scripts`).
- Nunca use `dangerously-allow-all-scripts`.
- Atualize dependências uma vez por mês, com os testes verdes.
- Remova dependência sem uso.

### Git

- Faça commit pequeno, com um assunto.
- Escreva a mensagem em português.
- Use um ramo por task.
- Entregue código, teste e documento juntos.
- Nunca versione `.env`, chave ou dado pessoal.

## Critério de pronto

- Do zero, os comandos de [Rodar no lab](#rodar-no-lab) sobem banco, armazenamento, API e web.
- F01 a F08 funcionam na web com a API real, iguais ao hi-fi do EP01, no celular e no desktop, nos dois temas, salvo as decisões.
- Cada tela trata carregamento, vazio e erro. A UI decide o erro por `code`.
- `typecheck`, `lint`, testes e build passam. BDD e Playwright passam no CI, sem simulação.
- O armazenamento do navegador tem só o token do aparelho como credencial. Nenhum token aparece em URL ou log.
- As [boas práticas](#boas-práticas) são seguidas.

## Viabilidade e riscos

- Viável: a mudança de padrão soma as tarefas A1 a A3.
- Cartão copiado dá acesso à conta e não há tela de troca. Avise para não compartilhar; `badge_version` permite invalidar; desenhe “gerar novo cartão” antes de abrir ao público.
- `BADGE_SECRET` vazado ou trocado: mantenha fora do Git; a troca invalida todos os cartões.
- O token do aparelho vence após 400 dias sem uso. Sem cartão baixado, a conta se perde até o EP21.
- Safari apaga o armazenamento gravado por script após 7 dias de uso sem interação com o site: o token do aparelho se perde. A conta volta só pelo cartão. Teste no Safari real antes de abrir ao público.
- XSS lê o token do aparelho no `localStorage` e toma a conta. Mantenha CSP e nenhum script de terceiro.
- `JWT_SECRET` vazado permite forjar sessão: mantenha fora do Git; a troca invalida todos os tokens e as contas só voltam pelo cartão.
- Armazenamento S3 sem produto escolhido: a porta `ObjectStorage` isola a troca.
- Versões novas (NestJS 12, TypeORM 1.1, Vite 8): a tarefa A1 valida o conjunto antes das funções.
- Limite de chamadas em memória vale para uma instância. Use armazenamento compartilhado na publicação.
- Retenção de IP e agente: confirme o prazo com o jurídico.
- Câmera exige HTTPS ou `localhost`: o campo de código é a alternativa.
- Publicação (fora do EP01): HTTPS, proxy de mesma origem, `index.html` como retorno, `S3_PUBLIC_ENDPOINT`, `TRUST_PROXY` e segredos fora do Git.

## Fontes

- [OWASP · Session Management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
- [RFC 8725 · JWT: boas práticas](https://www.rfc-editor.org/rfc/rfc8725)
- [WebKit · limite de 7 dias](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/)
- [RFC 9457 · Problem Details](https://www.rfc-editor.org/rfc/rfc9457)
- [Node.js · calendário de versões](https://github.com/nodejs/Release)
- [NestJS · guia de migração 12](https://docs.nestjs.com/migration-guide)
- [React Router · atualização para a v8](https://reactrouter.com/upgrading/v7)
- [TypeORM · atualização para a 1.0](https://typeorm.io/docs/releases/1.0/upgrading-from-0.3/)
- [npm 12 · configuração](https://docs.npmjs.com/cli/v12/using-npm/config)
- [npm 12 · approve-scripts](https://docs.npmjs.com/cli/v12/commands/npm-approve-scripts)
- [Imagem oficial do PostgreSQL](https://hub.docker.com/_/postgres)
- [MinIO arquivado · alternativas](https://pinggy.io/blog/minio_archived_self_hosted_s3_alternatives/)

## Rollback

- Use `git revert` no commit desta revisão para voltar ao plano anterior.
