# Endpoints e contratos — Conta simplificada (EP01 · F01–F03, F06, F08)

**Stack:** [`tecnologia.md`](tecnologia.md) · **Modelagem:** [`modelagem-conta-simplificada.md`](modelagem-conta-simplificada.md) · **Wireframe:** [`../wireframes/completo.html`](../wireframes/completo.html)#ep01

**Base:** `/v1` · REST JSON · IDs públicos = `uuid` (`public_id`; nunca `bigint` interno)

## Auth

| Peça | Contrato |
|------|----------|
| Credencial do aparelho | `clientUuid` = UUID **v4** aleatório gerado no cliente. Vale como senha: só trafega no body do `POST /v1/sessions`; servidor guarda só o SHA-256, nunca devolve nem loga |
| Token | JWT Bearer (`sub` = conta, `sid` = sessão) · validade 30 dias · header `Authorization: Bearer <token>` |
| Armazenamento cliente | SecureStore / Keychain (app) ou storage seguro da sessão (web); **não** expor em URL/logs |
| Sessão válida | assinatura e `exp` ok + sessão `sid` com `revoked_at IS NULL` + `accounts.status = active` |
| Renovação | `401` → cliente refaz `POST /v1/sessions` (se não saiu) e substitui o token |

### Regras do cliente

| Momento | Regra |
|---------|-------|
| Abrir o app | Sem flag `signedOut` → `POST /v1/sessions` → guarda o JWT |
| Requests autenticadas | `Authorization: Bearer <token>` |
| Sair / desativar (F08) | Apaga o JWT; **mantém** o `clientUuid`, grava `signedOut`; só volta quando o usuário tocar em **entrar** (F01) |
| Excluir (F08) | Apaga JWT + `clientUuid`, grava `signedOut`; **entrar** gera UUID novo |
| Tela F01 / F06 | O “uuid” exibido é `Account.id`, **nunca** o `clientUuid` |

## Envelope de erro

```json
{ "error": { "code": "unauthorized", "message": "…" } }
```

| HTTP | `code` | Onde |
|------|--------|------|
| 400 | `validation_error` | body / arquivo inválido |
| 401 | `unauthorized` | rotas com Bearer |
| 403 | `account_deactivated` | só `POST /v1/sessions` |
| 413 | `payload_too_large` | avatar |
| 415 | `unsupported_media_type` | avatar |
| 429 | `rate_limited` | `POST /v1/sessions` |

## DTOs

### `Account`

```json
{
  "id": "uuid",
  "handle": null,
  "displayName": null,
  "status": "active",
  "avatar": { "id": "uuid", "url": "https://…" },
  "createdAt": "2026-11-28T19:00:00.000Z"
}
```

- `handle` null → UI `@voce` (F02/F06)
- `avatar` null → sem foto; `url` = GET assinada, TTL 1 h
- `status`: sempre `active` nas respostas (os demais não autenticam)

### `Session`

```json
{
  "id": "uuid",
  "createdAt": "2026-11-28T19:00:00.000Z",
  "lastSeenAt": "2026-11-28T19:00:00.000Z"
}
```

## Mapa F → endpoint

| F | Capacidade | Método · path |
|---|------------|---------------|
| F01 | Sessão UUID / conta implícita | `POST /v1/sessions` |
| F02 | Hub Conta | `GET /v1/me` |
| F03 | Foto — salvar | `POST /v1/me/avatar` |
| F03 | Foto — remover | `DELETE /v1/me/avatar` |
| F06 | Crachá | sem endpoint — monta no front com `GET /v1/me` (ver descritivo abaixo) |
| F08 | Reativar (volta pelo **entrar**) | `POST /v1/sessions` com `reactivate: true` |
| F08 | Sair deste aparelho | `DELETE /v1/sessions/current` |
| F08 | Desativar conta | `POST /v1/me/deactivate` |
| F08 | Excluir conta | `DELETE /v1/me` |

## Endpoints

### `POST /v1/sessions` — F01

| | |
|--|--|
| **O quê** | Entra pelo UUID do aparelho: UUID já vinculado → mesma conta (reusa a sessão ativa ou abre outra); UUID desconhecido → cria conta + sessão. |
| **Por quê** | Garante “já cadastrado” sem login/senha — toda abertura do app precisa de conta + JWT válidos. |
| **Onde** | Abertura do app / web e botão **entrar** (tela F01 · Sessão UUID); pré-requisito das telas autenticadas do EP01. |

**Auth:** nenhuma (bootstrap) · limite 10 req/min por IP  
**Body** (`Content-Type: application/json`; `reactivate` opcional, padrão `false`):

```json
{ "clientUuid": "uuid-v4", "reactivate": false }
```

**Resposta `200`:**

```json
{
  "accessToken": "<jwt>",
  "tokenType": "Bearer",
  "expiresIn": 2592000,
  "account": { /* Account */ },
  "session": { /* Session */ },
  "created": true
}
```

Cliente guarda `accessToken` e envia nas próximas requests.

| Situação do `clientUuid` | Resultado |
|--------------------------|-----------|
| Desconhecido (ou conta excluída) | Cria conta + sessão · `created: true` |
| Conta ativa, sessão ativa | Reemite JWT, atualiza `last_seen_at` |
| Conta ativa, sessão revogada | Nova sessão na **mesma** conta |
| Conta desativada, `reactivate: false` | `403 account_deactivated` → cliente pergunta se quer reativar |
| Conta desativada, `reactivate: true` | `status = active` + nova sessão |

Dois requests simultâneos com o mesmo UUID: violação do unique → repetir a transação uma vez.

### `GET /v1/me` — F02 · F06

| | |
|--|--|
| **O quê** | Devolve a conta da sessão (id, handle, nome, status, avatar com URL assinada). Crachá é só projeção desses campos — sem tabela/endpoint próprio. |
| **Por quê** | Hub Conta e crachá precisam dos mesmos dados públicos da conta; um GET evita duplicar contrato. |
| **Onde** | Tela F02 · Conta (hub: `@voce`, avatar, links); tela F06 · Crachá / cartão (avatar + handle + `id`); refresh ao voltar dessas telas. **Baixar / compartilhar** = imagem gerada no front (bucket libera CORS `GET` para a origem web). |

**Auth:** Bearer  
**Resposta `200`:** `Account`

### `POST /v1/me/avatar` — F03

| | |
|--|--|
| **O quê** | Recebe a imagem (multipart), reprocessa, grava no object storage, cria `media_assets` (`kind=avatar`) e aponta `accounts.avatar_asset_id`. Avatar anterior: soft-delete + apaga o objeto. |
| **Por quê** | Persistência da foto de perfil usada no hub, no crachá e em telas futuras que mostram a conta. |
| **Onde** | Tela F03 · Foto de perfil — ações galeria/câmera + **salvar foto**. |

**Auth:** Bearer  
**Content-Type:** `multipart/form-data` · campo `file`  
**Limites:** `image/jpeg` \| `image/png` \| `image/webp` (conferido pelo conteúdo, não pelo header) · máx. 5 MiB  
**Processamento:** corrige orientação, remove EXIF (GPS), recorta 512×512, salva WebP  
**Resposta `200`:** `Account` (com `avatar` novo)

### `DELETE /v1/me/avatar` — F03

| | |
|--|--|
| **O quê** | Soft-delete do avatar (`media_assets.deleted_at`), apaga o objeto e zera `accounts.avatar_asset_id`. |
| **Por quê** | Usuário pode ficar sem foto; hub/crachá voltam ao placeholder. |
| **Onde** | Tela F03 · Foto de perfil — botão **remover**. |

**Auth:** Bearer  
**Resposta `200`:** `Account` (`avatar: null`)  
Sem avatar → `200` idempotente.

### `DELETE /v1/sessions/current` — F08 sair

| | |
|--|--|
| **O quê** | Revoga só a sessão do JWT atual (`revoked_at = now()`). Cliente apaga o token e mantém o `clientUuid`. |
| **Por quê** | “Sair deste aparelho” sem perder a conta — o UUID local gera nova sessão nela. |
| **Onde** | Hub F02 link **sair** → tela F08 · Sair / desativar — botão **sair deste aparelho**. |

**Auth:** Bearer  
**Resposta `204`:** sem body — cliente descarta o `accessToken`

### `POST /v1/me/deactivate` — F08 desativar

| | |
|--|--|
| **O quê** | Marca `accounts.status = deactivated` e revoga **todas** as sessões da conta. |
| **Por quê** | Pausa a conta sem excluir; dados e handle ficam guardados até reativar pelo **entrar**. |
| **Onde** | Tela F08 · Sair / desativar — botão **desativar conta**. |

**Auth:** Bearer  
**Resposta `204`:** sem body — cliente descarta o `accessToken`

### `DELETE /v1/me` — F08 excluir

| | |
|--|--|
| **O quê** | Exclusão sem volta: `status = deleted`, apaga handle, nome e foto (objeto incluso), revoga as sessões e desvincula o UUID. |
| **Por quê** | Excluir de fato (LGPD), diferente de desativar. IP e datas das sessões ficam pelo prazo legal. |
| **Onde** | Tela F08 · Sair / desativar — botão **excluir conta**. |

**Auth:** Bearer  
**Resposta `204`:** sem body — cliente descarta o `accessToken`

## Fora deste EP

- `PATCH /me` (handle / nome) · e-mail/senha/termos → EP21
- Listar aparelhos
- Recuperar conta se o app/navegador perder o UUID → exige login (EP21)
- Job que expurga IP/UA após o prazo legal (confirmar com jurídico; Marco Civil: 6 meses)
- Presign upload (MVP = multipart na API)
- OpenAPI gerado — espelhar este doc no Nest (`@nestjs/swagger`) na implementação

## Rollback

Remover este arquivo e a linha em [`README.md`](README.md) / [`../README.md`](../README.md).
