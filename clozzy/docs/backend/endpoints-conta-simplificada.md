# Endpoints e contratos — Conta simplificada (EP01 · F01–F05)

**Stack:** [`tecnologia.md`](tecnologia.md) · **Modelagem:** [`modelagem-conta-simplificada.md`](modelagem-conta-simplificada.md) · **Wireframe:** [`../wireframes/completo.html`](../wireframes/completo.html)#ep01

**Base:** `/v1` · REST JSON · IDs públicos = `uuid` (`public_id`; nunca `bigint` interno)

## Auth

| Peça | Contrato |
|------|----------|
| Cookie | `clozzy_session` — JWT httpOnly · `Secure` · `SameSite=Lax` · path `/` |
| Bootstrap | body `clientUuid` (uuid do aparelho) |
| Sessão válida | cookie presente + `sessions.revoked_at IS NULL` + `accounts.status = active` |
| Cliente | persiste `clientUuid` localmente; apaga no sair (F05) |

## Envelope de erro

```json
{ "error": { "code": "unauthorized", "message": "…" } }
```

| HTTP | `code` |
|------|--------|
| 400 | `validation_error` |
| 401 | `unauthorized` |
| 403 | `forbidden` (conta desativada/excluída) |
| 404 | `not_found` |
| 409 | `conflict` (sessão ativa p/ outro fluxo) |
| 413 | `payload_too_large` |
| 415 | `unsupported_media_type` |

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

- `handle` null → UI `@voce` (F02/F04)
- `avatar` null → sem foto; `url` = GET assinada (TTL curto)
- `status`: `active` \| `deactivated` \| `deleted`

### `Session`

```json
{
  "id": "uuid",
  "clientUuid": "uuid",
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
| F04 | Crachá | sem endpoint — usa `GET /v1/me` |
| F05 | Sair deste aparelho | `DELETE /v1/sessions/current` |
| F05 | Desativar conta | `POST /v1/me/deactivate` |
| F05 | Excluir conta | `DELETE /v1/me` |

## Endpoints

### `POST /v1/sessions` — F01

Abre sessão pelo UUID do aparelho. Sem sessão ativa → cria `accounts` + `sessions`. Com sessão ativa no mesmo `clientUuid` → reemite JWT e atualiza `last_seen_at`.

**Auth:** nenhuma (bootstrap)  
**Body:**

```json
{ "clientUuid": "uuid" }
```

**Resposta `200`:** `Set-Cookie: clozzy_session=…`

```json
{
  "account": { /* Account */ },
  "session": { /* Session */ },
  "created": true
}
```

- `created: true` = conta nascida neste request
- Conta `deactivated`/`deleted` → `403 forbidden`

### `GET /v1/me` — F02 · F04

Hub Conta e dados do crachá (projeção; sem tabela).

**Auth:** cookie  
**Resposta `200`:** `Account`

### `POST /v1/me/avatar` — F03

Upload da foto de perfil → object storage + `media_assets` (`kind=avatar`) + aponta `accounts.avatar_asset_id`. Substitui avatar anterior (soft-delete do asset antigo).

**Auth:** cookie  
**Content-Type:** `multipart/form-data` · campo `file`  
**Limites:** mime `image/jpeg` \| `image/png` \| `image/webp` · máx. 5 MiB  
**Resposta `200`:** `Account` (com `avatar` novo)

### `DELETE /v1/me/avatar` — F03

Remove foto: `media_assets.deleted_at` + `accounts.avatar_asset_id = null`.

**Auth:** cookie  
**Resposta `200`:** `Account` (`avatar: null`)  
Sem avatar → `200` idempotente.

### `DELETE /v1/sessions/current` — F05 sair

Revoga a sessão do cookie (`revoked_at = now()`). Cliente apaga `clientUuid` local.

**Auth:** cookie  
**Resposta `204`:** limpa `clozzy_session` (`Max-Age=0`)

### `POST /v1/me/deactivate` — F05 desativar

`accounts.status = deactivated`. Revoga **todas** as sessões da conta.

**Auth:** cookie  
**Resposta `204`:** limpa cookie

### `DELETE /v1/me` — F05 excluir

`status = deleted`, `deleted_at = now()`. Revoga todas as sessões.

**Auth:** cookie  
**Resposta `204`:** limpa cookie

## Fora deste EP

- `PATCH /me` (handle / nome) · e-mail/senha/termos → EP21
- Listar aparelhos · reativar conta
- Presign upload (MVP = multipart na API)
- OpenAPI gerado — espelhar este doc no Nest (`@nestjs/swagger`) na implementação

## Rollback

Remover este arquivo e a linha em [`README.md`](README.md) / [`../README.md`](../README.md).
