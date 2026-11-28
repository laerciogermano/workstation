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
| F04 | Crachá | sem endpoint — monta no front com `GET /v1/me` (ver descritivo abaixo) |
| F05 | Sair deste aparelho | `DELETE /v1/sessions/current` |
| F05 | Desativar conta | `POST /v1/me/deactivate` |
| F05 | Excluir conta | `DELETE /v1/me` |

## Endpoints

### `POST /v1/sessions` — F01

| | |
|--|--|
| **O quê** | Bootstrap de sessão: recebe o UUID local do aparelho; se não houver sessão ativa, cria `accounts` + `sessions`; se já houver, reemite JWT e atualiza `last_seen_at`. |
| **Por quê** | Garante “já cadastrado” sem login/senha — toda abertura do app precisa de conta + cookie válidos. |
| **Onde** | Cold start do app / web (tela F01 · Sessão UUID); pré-requisito de qualquer tela autenticada do EP01. |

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

| | |
|--|--|
| **O quê** | Devolve a conta da sessão (handle, nome, status, avatar com URL assinada). Crachá é só projeção desses campos — sem tabela/endpoint próprio. |
| **Por quê** | Hub Conta e crachá precisam dos mesmos dados públicos da conta; um GET evita duplicar contrato. |
| **Onde** | Tela F02 · Conta (hub: `@voce`, avatar, links); tela F04 · Crachá / cartão (avatar + handle + uuid); refresh ao voltar dessas telas. |

**Auth:** cookie  
**Resposta `200`:** `Account`

### `POST /v1/me/avatar` — F03

| | |
|--|--|
| **O quê** | Recebe a imagem (multipart), grava no object storage, cria `media_assets` (`kind=avatar`) e aponta `accounts.avatar_asset_id`. Substitui avatar anterior (soft-delete do asset antigo). |
| **Por quê** | Persistência da foto de perfil usada no hub, no crachá e em telas futuras que mostram a conta. |
| **Onde** | Tela F03 · Foto de perfil — ações galeria/câmera + **salvar foto**. |

**Auth:** cookie  
**Content-Type:** `multipart/form-data` · campo `file`  
**Limites:** mime `image/jpeg` \| `image/png` \| `image/webp` · máx. 5 MiB  
**Resposta `200`:** `Account` (com `avatar` novo)

### `DELETE /v1/me/avatar` — F03

| | |
|--|--|
| **O quê** | Soft-delete do avatar (`media_assets.deleted_at`) e zera `accounts.avatar_asset_id`. |
| **Por quê** | Usuário pode ficar sem foto; hub/crachá voltam ao placeholder. |
| **Onde** | Tela F03 · Foto de perfil — botão **remover**. |

**Auth:** cookie  
**Resposta `200`:** `Account` (`avatar: null`)  
Sem avatar → `200` idempotente.

### `DELETE /v1/sessions/current` — F05 sair

| | |
|--|--|
| **O quê** | Revoga só a sessão do cookie atual (`revoked_at = now()`) e limpa o cookie. Cliente apaga o `clientUuid` local. |
| **Por quê** | “Sair deste aparelho” sem apagar a conta — próximo UUID gera nova sessão/conta implícita. |
| **Onde** | Hub F02 link **sair** → tela F05 · Sair / desativar — botão **sair deste aparelho**. |

**Auth:** cookie  
**Resposta `204`:** limpa `clozzy_session` (`Max-Age=0`)

### `POST /v1/me/deactivate` — F05 desativar

| | |
|--|--|
| **O quê** | Marca `accounts.status = deactivated` e revoga **todas** as sessões da conta. |
| **Por quê** | Pausa a conta sem exclusão definitiva; bloqueia novos usos até fluxo futuro de reativação (fora do EP01). |
| **Onde** | Tela F05 · Sair / desativar — botão **desativar conta**. |

**Auth:** cookie  
**Resposta `204`:** limpa cookie

### `DELETE /v1/me` — F05 excluir

| | |
|--|--|
| **O quê** | Soft-delete da conta (`status = deleted`, `deleted_at = now()`) e revoga todas as sessões. |
| **Por quê** | Cumpre o pedido de excluir conta do wireframe; dados deixam de autenticar. |
| **Onde** | Tela F05 · Sair / desativar — botão **excluir conta**. |

**Auth:** cookie  
**Resposta `204`:** limpa cookie

## Fora deste EP

- `PATCH /me` (handle / nome) · e-mail/senha/termos → EP21
- Listar aparelhos · reativar conta
- Presign upload (MVP = multipart na API)
- OpenAPI gerado — espelhar este doc no Nest (`@nestjs/swagger`) na implementação

## Rollback

Remover este arquivo e a linha em [`README.md`](README.md) / [`../README.md`](../README.md).
