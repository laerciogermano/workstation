# Boas práticas / tendências — setup frontend (React · Vite/Expo · auth cliente)

**Escopo:** subsidiar setup da app + definição de tecnologia + componentes (EP01 Conta).  
**Alvo:** contratos [`../backend/endpoints-conta-simplificada.md`](../backend/endpoints-conta-simplificada.md) · wireframe [`../wireframes/completo.html`](../wireframes/completo.html)#ep01 · stack backend [`../backend/tecnologia.md`](../backend/tecnologia.md).

## Veredito vs contratos atuais

| Prática de mercado | Clozzy hoje | Ação |
|--------------------|-------------|------|
| Separar **server state** (API) de **client state** (UI/flags) | implícito | TanStack Query p/ `/me`/`sessions`; Context/Zustand só p/ `signedOut`, tema, shell |
| `QueryClient` único no ciclo do browser | não há app | 1 instância estável; não recriar no render |
| Feature folders (`features/account`, `shared/api`, `shared/ui`) | não há app | Scaffold EP01 por feature; UI kit em `shared/ui` |
| TS `strict` + path aliases (`@/`) + ESLint flat | padrão workspace | No bootstrap; CI: `typecheck` · `lint` · `test` · `build` |
| Vitest + Testing Library (`getByRole` primeiro) | — | No setup; MSW p/ envelope `{ error: { code } }` |
| Auth: nativo = SecureStore/Keychain; web = preferir memória ou BFF cookie | ✅ contrato: SecureStore / storage seguro; Bearer no header | Adapter `TokenStore` + `ClientUuidStore`; **nunca** JWT/UUID em URL/logs |
| `clientUuid` = UUID v4 **persistente** (1× por aparelho) | ✅ endpoints | Gerar com `crypto.randomUUID()`; gravar; reusar; só regenerar em **excluir** |
| Bootstrap: abrir app → `POST /v1/sessions` se sem `signedOut` | ✅ | Gate de sessão no shell antes das rotas autenticadas |
| `401` → novo `POST /sessions` (se não saiu) e substitui JWT | ✅ | Interceptor HTTP único; evita waterfall por tela |
| Env só `API_BASE_URL` (sem secrets no bundle) | — | `VITE_` / `EXPO_PUBLIC_` / equivalente; sem chave JWT no front |
| Monorepo só com ≥2 apps deployáveis | wire mobile+web | **App único** no EP01; monorepo quando nativo+web divergirem de verdade |
| Vite SPA vs Next vs Expo | ✅ [`tecnologia.md`](tecnologia.md): Vite SPA | Next/Expo fora do EP01 |

## Tendências úteis (2025–2026)

1. **Vite = build; Next = modelo de app** — SPA app-shell (conta, feed autenticado) encaixa Vite + router + Query; Next quando SEO/HTML inicial (capa pública de reels) importar. Expo SecureStore quando superfície nativa.
2. **Server state ≠ UI state** — Query p/ dados da API; store local só p/ flags (`signedOut`) e UI efêmera.
3. **Token storage** — nativo: Keychain/Keystore; web sem BFF: memória > sessionStorage ≫ localStorage (XSS); contrato Clozzy já exige Bearer (sem cookie httpOnly no MVP).
4. **Feature-sliced leve** — `features/<domínio>` + `shared/{api,ui,lib}`; ESLint boundaries se o time crescer.
5. **CI desde o dia 0** — format/lint/typecheck/unit; preview deploy depois; E2E (Playwright) só nos fluxos F01–F03, F06, F08.
6. **React 19** — evitar `useEffect` p/ dados derivados; Compiler se a stack adotar; `'use client'` só se houver RSC.

## Recomendações p/ setup (EP01)

### Dia 0 (obrigatório)

- TypeScript `strict`, aliases `@/`, scripts `dev` · `build` · `typecheck` · `lint` · `test`
- Árvore mínima:

```text
src/
  app/                 # providers, router, bootstrap sessão
  features/account/    # F01–F03, F06, F08 (hub, avatar, crachá, sair)
  shared/api/          # fetch + Bearer + envelope de erro
  shared/auth/         # ClientUuidStore · TokenStore · signedOut
  shared/ui/           # primitivos (avatar, button, list-row)
```

- `ApiClient`: base URL env; injeta `Authorization`; mapeia `error.code`; retry de sessão em `401`
- Providers: `QueryClientProvider` + auth bootstrap (`ensureSession`)
- Testes: Vitest + RTL; mock MSW de `POST /v1/sessions` e `GET /v1/me`

### Segurança / sessão (alinhar ao backend)

| Dado | Onde | Regra |
|------|------|--------|
| `clientUuid` | storage persistente | nunca logar; body só no `POST /sessions` |
| JWT | SecureStore (app) / storage de sessão (web) | header Bearer; apagar em sair/excluir |
| `signedOut` | storage | bloqueia auto-`POST /sessions` até “entrar” |
| `Account.id` | memória/cache Query | exibir no F01/F06; **não** confundir com `clientUuid` |

### Escolha de toolchain (insumo p/ “Definir Tecnologia”)

| Cenário EP01 | Preferência de mercado |
|--------------|------------------------|
| Web app-shell autenticado (hub Conta) | Vite + React 19 + React Router/TanStack Router |
| Capa pública SEO (reels sem login) | Next App Router (SC) + ilhas client |
| App store / SecureStore nativo | Expo (RN) + SecureStore |
| Web + nativo no mesmo corte | Expo Router web **ou** app web + app nativo depois — evitar monorepo prematuro |

## Fontes

- https://vercel.com/i/vite-vs-nextjs  
- https://react.dev/learn/you-might-not-need-an-effect  
- https://nextjs.org/docs/app/guides/production-checklist  
- https://tanstack.com/query/latest/docs/eslint/stable-query-client  
- https://docs.expo.dev/versions/latest/sdk/securestore/  
- https://fusionauth.io/docs/security/tokens-and-keys/token-storage  
- https://auth0.com/docs/secure/security-guidance/data-security/token-storage  
- https://feature-sliced.design/blog/frontend-monorepo-explained  
- https://testing-library.com/docs/queries/about/  
- [`core/definir-projeto-moderno/02-boas-praticas-stack/sintese/react.md`](../../../core/definir-projeto-moderno/02-boas-praticas-stack/sintese/react.md)

## Rollback

Remover este arquivo e a linha no [`README.md`](README.md) / [`../README.md`](../README.md).
