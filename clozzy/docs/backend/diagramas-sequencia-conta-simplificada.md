# Diagramas de sequência — Conta simplificada (EP01 · F01–F03, F06, F08)

**Entradas:** [`endpoints-conta-simplificada.md`](endpoints-conta-simplificada.md) · [`componentes-arquiteturais.md`](componentes-arquiteturais.md) · [`modelagem-conta-simplificada.md`](modelagem-conta-simplificada.md)  
**Atores:** Cliente · Sessions · Accounts · Media · Auth · Storage · Postgres

## Índice

| F | Fluxo | Endpoint |
|---|-------|----------|
| F01 | Abrir / entrar | `POST /v1/sessions` |
| F02 · F06 | Hub Conta / crachá | `GET /v1/me` |
| F03 | Salvar foto | `POST /v1/me/avatar` |
| F03 | Remover foto | `DELETE /v1/me/avatar` |
| F08 | Sair deste aparelho | `DELETE /v1/sessions/current` |
| F08 | Desativar conta | `POST /v1/me/deactivate` |
| F08 | Excluir conta | `DELETE /v1/me` |
| — | Guard JWT (rotas autenticadas) | `Authorization: Bearer` |

---

## F01 — Abrir / entrar (`POST /v1/sessions`)

```mermaid
sequenceDiagram
    actor C as Cliente
    participant S as Sessions
    participant A as Auth
    participant Acc as Accounts
    participant DB as Postgres

    C->>S: POST /v1/sessions { clientUuid, reactivate? }
    Note over S: rate-limit 10/min por IP
    S->>A: sha256(clientUuid)
    S->>DB: última sessão pelo hash

    alt hash desconhecido OU conta deleted
        S->>Acc: cria account (status=active)
        Acc->>DB: INSERT accounts
        S->>DB: INSERT sessions (hash)
        S->>A: JWT(sub, sid)
        S-->>C: 200 · created=true · accessToken + Account + Session
    else conta active + sessão ativa
        S->>DB: UPDATE last_seen_at
        S->>A: JWT(sub, sid)
        S-->>C: 200 · created=false · accessToken + Account + Session
    else conta active + sessão revogada
        S->>DB: INSERT sessions (mesma account, hash)
        S->>A: JWT(sub, sid)
        S-->>C: 200 · created=false · accessToken + Account + Session
    else conta deactivated + reactivate=true
        S->>Acc: status=active
        Acc->>DB: UPDATE accounts
        S->>DB: INSERT sessions
        S->>A: JWT(sub, sid)
        S-->>C: 200 · created=false · accessToken + Account + Session
    else conta deactivated + reactivate=false
        S-->>C: 403 account_deactivated
    end

    Note over S,DB: unique parcial no hash → corrida: retry 1× na transação
```

---

## Guard JWT — rotas autenticadas

```mermaid
sequenceDiagram
    actor C as Cliente
    participant G as AuthGuard
    participant A as Auth
    participant DB as Postgres
    participant H as Handler

    C->>G: request + Authorization Bearer
    G->>A: verifica assinatura + exp
    alt JWT inválido / expirado
        G-->>C: 401 unauthorized
    else ok
        G->>DB: sessão sid · revoked_at IS NULL + account status=active
        alt sessão revogada OU conta ≠ active
            G-->>C: 401 unauthorized
        else
            G->>H: request (accountId, sessionId)
        end
    end
```

---

## F02 · F06 — Hub Conta / crachá (`GET /v1/me`)

```mermaid
sequenceDiagram
    actor C as Cliente
    participant Acc as Accounts
    participant St as Storage
    participant DB as Postgres

    C->>Acc: GET /v1/me + Bearer
    Note over Acc: AuthGuard já validou
    Acc->>DB: SELECT account (+ avatar_asset)
    opt avatar_asset_id ≠ null
        Acc->>St: GetSignedURL(storage_key, TTL 1h)
    end
    Acc-->>C: 200 Account (handle null → UI @voce; crachá = projeção no front)
```

---

## F03 — Salvar foto (`POST /v1/me/avatar`)

```mermaid
sequenceDiagram
    actor C as Cliente
    participant M as Media
    participant St as Storage
    participant DB as Postgres

    C->>M: POST /v1/me/avatar multipart file + Bearer
    M->>M: mime/size · strip EXIF · crop 512² · WebP
    alt inválido
        M-->>C: 400 / 413 / 415
    else ok
        M->>St: PutObject(storage_key)
        M->>DB: INSERT media_assets · UPDATE accounts.avatar_asset_id
        opt havia avatar anterior
            M->>DB: soft-delete media_assets antigo
            M->>St: DeleteObject(chave antiga)
        end
        M-->>C: 200 Account (avatar novo)
    end
```

---

## F03 — Remover foto (`DELETE /v1/me/avatar`)

```mermaid
sequenceDiagram
    actor C as Cliente
    participant M as Media
    participant St as Storage
    participant DB as Postgres

    C->>M: DELETE /v1/me/avatar + Bearer
    M->>DB: SELECT avatar_asset_id
    alt sem avatar
        M-->>C: 200 Account (avatar=null) · idempotente
    else com avatar
        M->>DB: soft-delete asset · SET avatar_asset_id=null
        M->>St: DeleteObject(storage_key)
        M-->>C: 200 Account (avatar=null)
    end
```

---

## F08 — Sair deste aparelho (`DELETE /v1/sessions/current`)

```mermaid
sequenceDiagram
    actor C as Cliente
    participant S as Sessions
    participant DB as Postgres

    C->>S: DELETE /v1/sessions/current + Bearer
    S->>DB: UPDATE sessions SET revoked_at=now() WHERE sid
    Note over DB: client_uuid_hash permanece
    S-->>C: 204
    Note over C: apaga JWT · mantém clientUuid · signedOut=true
```

---

## F08 — Desativar conta (`POST /v1/me/deactivate`)

```mermaid
sequenceDiagram
    actor C as Cliente
    participant Acc as Accounts
    participant S as Sessions
    participant DB as Postgres

    C->>Acc: POST /v1/me/deactivate + Bearer
    Acc->>DB: UPDATE accounts SET status=deactivated
    Acc->>S: revogar todas as sessões da conta
    S->>DB: UPDATE sessions SET revoked_at=now() WHERE account_id
    Note over DB: hashes mantidos (reativar via F01)
    Acc-->>C: 204
    Note over C: apaga JWT · mantém clientUuid
```

---

## F08 — Excluir conta (`DELETE /v1/me`)

```mermaid
sequenceDiagram
    actor C as Cliente
    participant Acc as Accounts
    participant M as Media
    participant St as Storage
    participant S as Sessions
    participant DB as Postgres

    C->>Acc: DELETE /v1/me + Bearer
    Acc->>DB: status=deleted · deleted_at=now() · handle/nome/avatar_id=null
    opt tinha avatar
        Acc->>M: soft-delete asset
        M->>St: DeleteObject
        M->>DB: deleted_at no media_assets
    end
    Acc->>S: revogar sessões + desvincular UUID
    S->>DB: revoked_at=now() · client_uuid_hash=null
    Acc-->>C: 204
    Note over C: apaga JWT + clientUuid · próximo entrar = UUID novo (F01 created=true)
```

---

## Notas de implementação

- Controllers não falam com PG/S3 direto — só Service → TypeORM / StoragePort.
- Upload avatar síncrono (≤ 5 MiB); sem fila neste EP.
- F06 não tem endpoint próprio — só `GET /me` + render no cliente.
- Reativação = mesmo `POST /sessions` com `reactivate: true` (ramo em F01).

## Rollback

Remover este arquivo e a linha em [`README.md`](README.md) / [`../README.md`](../README.md).
