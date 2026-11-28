# Boas práticas / tendências — endpoints (NestJS · JWT · REST · S3)

**Escopo:** subsidiar definição/implementação dos endpoints EP01.  
**Alvo:** [`endpoints-conta-simplificada.md`](../../../clozzy/docs/backend/endpoints-conta-simplificada.md) · stack [`tecnologia.md`](../../../clozzy/docs/backend/tecnologia.md).

## Veredito vs contratos atuais

| Prática de mercado | Clozzy hoje | Ação |
|--------------------|-------------|------|
| Versionamento URI (`/v1`) + prefix estável | ✅ `/v1` | Manter |
| DTO + `ValidationPipe` (`whitelist` · `forbidNonWhitelisted` · `transform`) | implícito no contrato | Explicitar na impl Nest |
| Envelope de erro estável (`code` machine-readable) | ✅ `{ error: { code, message } }` | Manter; opcional `requestId` depois |
| OpenAPI gerado = contrato vivo (`@nestjs/swagger` + Bearer) | planejado na impl | Gerar na implementação; UI `/docs` só em dev |
| Auth global + rota pública explícita (`POST /sessions`) | padrão Nest | Guard global + `@Public()` no bootstrap |
| JWT com revogação server-side (`sid` + `revoked_at`) | ✅ | Manter (melhor que JWT “puro” 30d) |
| Access curto + refresh rotativo | não (JWT 30d + sessão) | Adiar; sessão stateful já cobre sair/desativar/excluir |
| Pin de `algorithms` no verify (anti `alg:none`) | não documentado | Explicitar na impl JWT |
| Rate limit no bootstrap de sessão | ✅ 10/min/IP | `@Throttle` no `POST /sessions`; Throttler global depois |
| Upload: sniff de magic bytes + limite 5 MiB + strip EXIF | ✅ | Manter |
| Presign direto ao bucket (MVP marketplace) | MVP = multipart na API | Manter MVP; presign em EP futuro se volume subir |
| `storage_key` só no server; GET assinada TTL curto | ✅ TTL 1 h | Manter |
| `204` em logout / deactivate / delete | ✅ | Manter |
| Pino JSON + redact `Authorization` / segredos | ✅ stack | Manter |
| Helmet + CORS explícito | fora do doc de endpoints | Na bootstrap Nest (impl) |

## Tendências úteis (2025–2026)

1. **Contrato = OpenAPI** — DTOs com `@ApiProperty` alinhados ao ValidationPipe; build falha se o doc não gerar; exemplos reais (UUID, ISO-8601, envelope de erro).
2. **Auth híbrida** — JWT carrega `sub`/`sid`; cada request valida assinatura + `exp` **e** sessão viva; logout = `revoked_at` (OWASP: revogação efetiva).
3. **Erros acionáveis** — um envelope; cliente ramifica só em `code`; `429` com backoff; sem stack/SQL na `message`.
4. **Upload** — MVP multipart ok até ~5 MiB; tendência de mercado = presign PUT/POST policy + confirm; server escolhe a key; content-type assinável.
5. **Observabilidade** — Pino com `requestId`; redact Bearer/`clientUuid`; contar `rate_limit_exceeded` sem logar credencial.
6. **Throttling seletivo** — mais apertado em `POST /sessions`; global brando no restante; Redis só com >1 réplica.

## Recomendações p/ implementação (EP01)

- `enableVersioning(URI)` · `ValidationPipe` global whitelist/forbid  
- `APP_GUARD` Auth + `@Public()` só em `POST /v1/sessions`  
- Verificar JWT com `algorithms: ['HS256']` (ou RS256 se chave assimétrica) + lookup `sessions.revoked_at IS NULL`  
- `@nestjs/throttler` no bootstrap de sessão; Helmet + CORS allowlist  
- Avatar: pipeline já no contrato (magic bytes → 512² WebP → S3 → `media_assets`)  
- Espelhar este contrato no Swagger; não expor `/docs` em prod

## Fontes

- https://docs.nestjs.com/tutorials/rest-api-jwt-authentication  
- https://docs.nestjs.com/security/rate-limiting  
- https://www.mytheon.dev/blog/openapi-swagger-nestjs/  
- https://www.mytheon.dev/blog/cors-rate-limiting-security-headers-nestjs/  
- https://cheatsheetseries.owasp.org/cheatsheets/JSON_Web_Token_Cheat_Sheet.html  
- https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html  
- https://jamescmooney.com/guides/api-design/  
- https://completefrontend.com/system-design/learn/file-uploads  
- https://fabwaseem.com/blog/secure-nestjs-prisma-api-starter  

## Rollback

Remover este anexo e o canônico `clozzy/docs/backend/boas-praticas-endpoints.md` (+ linha no README).
