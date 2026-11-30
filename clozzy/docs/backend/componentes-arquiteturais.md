# Componentes arquiteturais — Backend Conta simplificada (EP01)

**Escopo:** C4 L1–L3 + módulos Nest da API EP01 (F01–F03, F06, F08).  
**Entradas:** [`tecnologia.md`](tecnologia.md) · [`modelagem-conta-simplificada.md`](modelagem-conta-simplificada.md) · [`endpoints-conta-simplificada.md`](endpoints-conta-simplificada.md)  
**Wireframe:** [`../wireframes/completo.html`](../wireframes/completo.html)#ep01

## 1. Contexto (C4 L1)

```mermaid
C4Context
    title Clozzy — Conta simplificada

    Person(user, "Usuário", "App / web · UUID do aparelho")
    System_Boundary(cz, "Clozzy") {
        System(api, "Clozzy API", "Sessão, hub Conta, avatar, ciclo de vida")
        SystemDb(pg, "PostgreSQL", "accounts · sessions · media_assets")
        System(minio, "MinIO", "Avatar · arquivos no disco da máquina")
    }

    Rel(user, api, "HTTPS · REST /v1 · JWT Bearer")
    Rel(api, pg, "SQL / TypeORM")
    Rel(api, minio, "S3 API · Put/Delete/GetSigned")
```

## 2. Contêineres (C4 L2)

| Contêiner | Tech | Responsabilidade |
|-----------|------|------------------|
| **api** | NestJS 11 | Auth JWT, regras F01–F03, F06, F08, validação, orquestra PG + storage |
| **Postgres** | PG 16 · schema `clozzy` | Fonte da verdade |
| **MinIO** | S3-compatible · **data dir no disco local** | Bytes do avatar; metadados no PG |

**Por que MinIO (não FS puro nem S3 cloud no lab):** grava no disco da máquina; URL assinada, buckets, policies e console prontos; API idêntica a S3/R2 — `StoragePort` não muda em prod. FS puro exigiria reimplementar signed URL e políticas.

Cliente (app/web) fica fora deste corte — só consome `/v1`.

## 3. Componentes da API (C4 L3)

```mermaid
C4Component
    title api — componentes EP01

    Container_Boundary(api, "Clozzy API") {
        Component(sessions, "SessionsModule", "Nest", "POST/DELETE sessão · bootstrap UUID")
        Component(accounts, "AccountsModule", "Nest", "GET/DELETE /me · deactivate")
        Component(media, "MediaModule", "Nest", "avatar upload/remove")
        Component(auth, "AuthModule", "Nest", "JWT issue/validate · guard · hash UUID")
        Component(storage, "StorageModule", "Nest", "porta ObjectStorage → MinIO")
        Component(common, "Common", "Nest", "erro envelope · rate-limit · Pino")
    }

    Rel(sessions, auth, "emite / valida JWT")
    Rel(sessions, accounts, "cria / reativa conta")
    Rel(accounts, media, "limpa avatar ao excluir")
    Rel(media, storage, "grava / apaga objeto")
    Rel(auth, sessions, "sid → sessão ativa")
```

| Componente | Responsabilidade | Não faz |
|------------|------------------|---------|
| **SessionsModule** | `POST /v1/sessions`, `DELETE /v1/sessions/current`; resolve hash → conta; cria sessão; rate-limit IP | Alterar handle/nome |
| **AccountsModule** | `GET /v1/me`, `POST /v1/me/deactivate`, `DELETE /v1/me`; monta DTO `Account` (+ URL assinada) | Upload multipart |
| **MediaModule** | `POST/DELETE /v1/me/avatar`; processa imagem (EXIF off, 512² WebP); aponta `avatar_asset_id` | Presign client-side |
| **AuthModule** | Hash SHA-256 do `clientUuid`; JWT (`sub`/`sid`); `JwtAuthGuard`; checa `revoked_at` + `status=active` | Login e-mail/senha (EP21) |
| **StorageModule** | Porta `ObjectStorage` + adapter MinIO (S3 SDK); signed GET TTL 1 h | Metadados de conta |
| **Common** | Envelope `{ error: { code, message } }`; ValidationPipe; Pino redact; health | Domínio de negócio |

## 4. Árvore Nest (alvo)

```text
api/src/
├── main.ts
├── app.module.ts
├── common/                 # filter, pipe, logger
├── auth/                   # JwtStrategy, Guard, hash, token service
├── sessions/               # controller + service + DTOs
├── accounts/               # MeController + AccountsService + entities
├── media/                  # AvatarController + MediaService + entity
├── storage/                # ObjectStoragePort + MinioAdapter (S3 SDK)
└── database/               # TypeORM config · migrations EP01
```

Entidades TypeORM espelham [`modelagem-conta-simplificada.md`](modelagem-conta-simplificada.md): `Account`, `Session`, `MediaAsset`.  
Crachá (F06) = projeção no front a partir de `GET /me` — sem módulo.

## 5. Fluxos críticos

Sequências completas (todos os ramos F01–F03, F06, F08 + Guard): [`diagramas-sequencia-conta-simplificada.md`](diagramas-sequencia-conta-simplificada.md).

### F01 — Abrir / entrar (`POST /v1/sessions`)

```mermaid
sequenceDiagram
    actor U as Cliente
    participant S as Sessions
    participant A as Auth
    participant Acc as Accounts
    participant DB as Postgres

    U->>S: clientUuid (+ reactivate?)
    S->>A: sha256(clientUuid)
    S->>DB: última sessão pelo hash
    alt desconhecido / conta excluída
        S->>Acc: cria account
        S->>DB: insert session
    else ativa + sessão ativa
        S->>DB: last_seen_at
    else ativa + revogada
        S->>DB: insert session (mesma conta)
    else desativada + reactivate
        S->>Acc: status=active
        S->>DB: insert session
    else desativada
        S-->>U: 403 account_deactivated
    end
    S->>A: JWT(sub, sid)
    S-->>U: accessToken + Account + Session
```

### F03 — Avatar (`POST /v1/me/avatar`)

```mermaid
sequenceDiagram
    actor U as Cliente
    participant M as Media
    participant St as Storage
    participant DB as Postgres

    U->>M: multipart file + Bearer
    M->>M: mime/size · crop 512 · WebP · strip EXIF
    M->>St: put(storage_key)
    M->>DB: insert media_assets · update avatar_asset_id
    opt avatar anterior
        M->>DB: soft-delete asset antigo
        M->>St: delete objeto antigo
    end
    M-->>U: Account
```

### F08 — Sair / desativar / excluir

| Ação | Componentes | Efeito |
|------|-------------|--------|
| Sair | Sessions | `revoked_at` na sessão do JWT; hash permanece |
| Desativar | Accounts → Sessions | `status=deactivated`; revoga todas as sessões |
| Excluir | Accounts → Media → Storage → Sessions | `deleted` + limpa PII; apaga avatar; `client_uuid_hash=null` nas sessões |

## 6. Fronteiras e dependências

```text
HTTP → Controller (DTO) → Service (regra) → TypeORM / StoragePort
                          ↑
                     AuthGuard (exceto POST /sessions)
```

- Controllers não acessam MinIO/SQL direto.
- `StorageModule` exporta só a porta; lab = MinIO (disco local); prod = mesmo adapter apontando R2/S3 se precisar.
- Sem fila/Redis neste EP (upload síncrono ≤ 5 MiB).
- Deploy lab: volume/host path `MINIO_DATA_DIR` (ex. `./data/minio`) — objetos ficam na máquina.

## 7. Riscos

| Risco | Mitigação |
|-------|-----------|
| Corrida no mesmo `clientUuid` | Unique parcial + retry 1× na transação |
| JWT válido após sair | Guard consulta `revoked_at` (não confiar só no `exp`) |
| Avatar órfão no bucket | Soft-delete + delete objeto na mesma request; job GC depois |
| Perda do UUID no cliente | Fora do EP — EP21 login formal |

## Rollback

Remover este arquivo e a linha em [`README.md`](README.md) / [`../README.md`](../README.md). Sem código ainda — só desenho.
