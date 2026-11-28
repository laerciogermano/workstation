# Boas práticas / tendências — modelagem (accounts · sessions · media_assets)

**Escopo:** subsidiar EP01 Conta simplificada.  
**Alvo:** [`modelagem-conta-simplificada.md`](../../../clozzy/docs/backend/modelagem-conta-simplificada.md) · defaults [`POSTGRES.md`](../../../core/definir-projeto-moderno/06-banco-postgresql/POSTGRES.md).

## Veredito vs modelagem atual

| Prática de mercado | Clozzy hoje | Ação |
|--------------------|-------------|------|
| PK `bigint identity` + `public_id` uuidv7 na API | ✅ | Manter |
| Credencial de sessão **só como hash** (nunca em claro) | ✅ `client_uuid_hash` | Manter |
| Soft delete + unique parcial `WHERE deleted_at IS NULL` | ✅ handle / sessão ativa | Manter |
| Status de negócio ≠ soft delete | ✅ `status` + `deleted_at` | Manter |
| Soft delete exige purge/GDDR real depois | ⚠ não documentado | Agendar hard-delete + apagar objeto |
| Sessão: `last_seen` / UA / `inet`; **não** amarrar validade a IP/UA | ✅ | Manter |
| Media: metadados no PG, bytes no object storage | ✅ | Manter |
| Chave de storage gerada pelo server (não filename do user) | implícito | Explicitar no upload |
| Dedup por content-hash / pins / GC | overkill p/ avatar EP01 | Adiar |
| Separar identidade (handle) de conta; unique só verificado | handle unique ativo | OK até e-mail (EP21) |
| `expires_at` em sessões | ausente (revogação explícita) | Opcional depois; sair/excluir já revoga |

## Tendências úteis (2025–2026)

1. **IDs híbridos** — interno compacto; externo uuidv7; ID ≠ autorização (checar dono em toda leitura).
2. **Auth schema** — `accounts` + `sessions` (token/device hashed) + credenciais futuras fora da linha de conta; soft delete → hard delete agendado (LGPD).
3. **Sessão (OWASP)** — entropia alta no segredo do cliente; store server-side por hash; revogação via `revoked_at`; UA/IP só auditoria/UX.
4. **Assets** — tabela de metadados + `storage_key` privado; soft delete + job que apaga blob órfão após grace; avatar = ponteiro mutável (`avatar_asset_id`), não embutir bytes.
5. **Índices** — só das queries quentes; unique parcial para “vivo”; FK indexada.

## Fontes

- https://codeaustral.com/blog/postgres-schema-design-saas  
- https://github.com/martinholovsky/sota-skills/blob/main/skills/sota-databases/rules/01-choosing-and-modeling.md  
- https://guptadeepak.com/ebooks/build-authentication-in-house/identity-data-model/  
- https://dev.to/thegdsks/the-8-tables-behind-a-real-auth-system-postgres-schema-explained-column-by-column-4g6o  
- https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html  
- https://artist-alley.org/docs/adr/0008-storage-architecture/  
- https://dev.to/rhysfalconer159/upload-user-avatars-with-nodejs-store-metadata-in-s3-compatible-storage-2bd3  

## Rollback

Remover este anexo e o canônico `clozzy/docs/backend/boas-praticas-modelagem-conta.md` (+ linha no README).
