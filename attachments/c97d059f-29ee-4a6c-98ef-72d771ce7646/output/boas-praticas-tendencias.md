# Boas práticas / tendências — frontend (React · SPA/PWA · auth Bearer)

**Escopo:** subsidiar definição da tecnologia frontend · EP01 Conta (F01–F05).  
**Alvo:** wireframe [`../wireframes/completo.html`](../wireframes/completo.html)#ep01 · API [`../backend/endpoints-conta-simplificada.md`](../backend/endpoints-conta-simplificada.md) · stack BE [`../backend/tecnologia.md`](../backend/tecnologia.md) · pacote [`core/definir-projeto-moderno`](../../../core/definir-projeto-moderno/README.md).

## Veredito vs Clozzy hoje

| Prática de mercado (2025–2026) | Clozzy hoje | Ação p/ decisão de stack |
|--------------------------------|-------------|---------------------------|
| React 19 + TypeScript `strict` | protótipos HTML/JS; lab `conectmax/vendas/web` = React 19 + Vite | Adotar React 19/TS; alinhar ao lab |
| App shell mobile-first + desktop rail (mesmo produto) | wireframes phone + browser | 1 codebase responsiva (tab bar / rail) |
| Cliente consome API REST versionada (`/v1`) | Nest + JWT Bearer já definidos | Front **só** HTTP; sem Server Actions no MVP Conta |
| Server state ≠ UI state (TanStack Query / equivalente) | — | Query p/ `/me`, sessions, avatar; Zustand/Context só sessão local |
| Auth: Bearer + storage seguro; renovar em `401` | contrato F01/F05 | `clientUuid` + JWT; `signedOut`; nunca UUID na URL |
| Upload avatar: multipart + preview local + progresso | contrato F03 (5 MiB, sniff server) | `FormData` + estados loading/erro; strip EXIF no BE |
| PWA / Add to Home Screen (rede social) | site estático hoje | Manifest + SW depois do shell; MVP Conta pode ser SPA pura |
| Next App Router / RSC = padrão mercado “full-stack” | API Nest **separada** | Preferir **Vite SPA** no EP01 (paridade lab); Next só se SEO de perfil público virar requisito |
| a11y: `getByRole`, hit ≥44px mobile, input ≥16px | marca + protótipo | Obrigatório na impl |
| Motion explica estado (não decora) | DS Editorial Bold + marca Clozzy | CSS → `motion/react` só em sheet/modal; `prefers-reduced-motion` |
| Testes: RTL + Vitest; e2e Playwright depois | — | Unit por feature Conta; e2e F01–F05 quando API up |

## Tendências úteis (2025–2026)

1. **Fronteira cliente/servidor** — mercado empurra RSC/Next; Clozzy já tem Nest REST → SPA/Vite consome `/v1` sem duplicar BFF no EP01.
2. **Server state com cache** — TanStack Query (dedupe, retry, optimistic em mute/sair); não `useEffect` + `fetch` solto.
3. **Sessão implícita** — gerar/persistir `clientUuid`; bootstrap `POST /sessions` ao abrir (se não `signedOut`); interceptor `Authorization`.
4. **URL como estado** — rotas shareable (`/conta`, `/conta/cracha`); Back/Forward reais (React Router).
5. **Optimistic UI** — sair/desativar: UI imediata + rollback se `4xx`; avatar: preview local até URL assinada.
6. **PWA progressiva** — shell Conta primeiro; `vite-plugin-pwa` / Serwist quando houver offline útil (não bloquear EP01).
7. **Calm product UI** — tipografia da marca; motion só confirmação/foco; anti-slop (sem purple glow / fade-up em tudo).
8. **CWV / INP** — listas virtuais só quando feed/reels; EP01 = telas curtas, bundle enxuto, imagens com dimensão.

## Implicações p/ Definir Tecnologia (próximo card)

| Camada | Direção recomendada | Motivo |
|--------|---------------------|--------|
| UI | React 19 + Vite 6 + TS strict | Lab + HMR; API Nest já separada |
| Rotas | React Router 7 | SPA Conta + expansão reels/DM |
| Dados remotos | TanStack Query v5 | `/me`, mutações F03/F05 |
| HTTP | `fetch` tipado ou Axios + Bearer | Alinha ao envelope `{ error: { code } }` |
| Estilo | CSS modules / tokens da marca Clozzy | Identidade verde; não shadcn default |
| Teste | Vitest + Testing Library | Pirâmide leve |
| Fora do EP01 | Next/RSC, Capacitor/RN, SW complexo, WebRTC | Outros EPs |

## Fontes

- https://react.dev/learn/you-might-not-need-an-effect  
- https://react.dev/reference/rsc/server-components  
- https://nextjs.org/docs/app/guides/production-checklist  
- https://nextjs.org/docs/app/guides/single-page-applications  
- https://vercel.com/design/guidelines  
- https://tanstack.com/query/latest/docs/framework/react/overview  
- https://progressivewebapps.com/tooling/  
- https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html  
- [`core/definir-projeto-moderno/02-boas-praticas-stack/sintese/react.md`](../../../core/definir-projeto-moderno/02-boas-praticas-stack/sintese/react.md)  
- [`.cursor/design-refs/modern-2026/MODERN-UI-MOTION.md`](../../../.cursor/design-refs/modern-2026/MODERN-UI-MOTION.md)

## Rollback

Remover este arquivo + pasta `frontend/` se vazia; tirar linha do [`../README.md`](../README.md).
