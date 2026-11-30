# Clozzy — Tecnologia frontend

**Escopo:** EP01 Conta simplificada (base para o restante).  
**Visão:** [`../../README.md`](../../README.md) · **Wireframe:** [`../wireframes/completo.html`](../wireframes/completo.html)#ep01 · **API:** [`../backend/tecnologia.md`](../backend/tecnologia.md) · [`../backend/endpoints-conta-simplificada.md`](../backend/endpoints-conta-simplificada.md)  
**Insumos:** [`boas-praticas-tendencias.md`](boas-praticas-tendencias.md) · [`boas-praticas-setup.md`](boas-praticas-setup.md)

## Decisão

| Camada | Tecnologia | Motivo |
|--------|------------|--------|
| Runtime / lang | TypeScript `strict` + Vite 6 | Paridade com `conectmax/vendas/web`; HMR; API Nest já separada |
| UI | React 19 | Lab + ecossistema; sem RSC no EP01 |
| Rotas | React Router 7 | SPA Conta (`/conta`, `/conta/cracha`); Back/Forward reais |
| Server state | TanStack Query v5 | `/me`, sessions, avatar; dedupe/retry/optimistic |
| Client state | Context ou Zustand enxuto | Só `signedOut`, tema, shell — não espelhar API |
| HTTP | `fetch` tipado (cliente único) + Bearer | Envelope `{ error: { code } }`; retry `401` → `POST /v1/sessions` |
| Auth local | `clientUuid` persistente + JWT em storage de sessão | Alinha ao contrato F01/F08; nunca UUID/JWT na URL/logs |
| Estilo | CSS modules + tokens da marca Clozzy | Identidade verde; sem shadcn/Inter default |
| Testes | Vitest + Testing Library (+ MSW) | Unit por feature Conta; Playwright e2e depois |
| Env | `VITE_API_BASE_URL` | Sem secrets no bundle |

## Viabilidade EP01

| Feature | Cobre? |
|---------|--------|
| F01 Sessão UUID / conta implícita | Sim — `clientUuid` + `POST /v1/sessions` + gate no shell |
| F02 Hub conta | Sim — Query `GET /v1/me` + rotas Conta |
| F03 Foto perfil | Sim — `FormData` multipart + preview + progresso |
| F06 Crachá | Sim — dados de `/me` (PDF/imagem no cliente) |
| F08 Sair / desativar / excluir | Sim — apaga JWT / flags `signedOut`; excluir regenera UUID |

## Fora deste corte

Next/RSC, Expo/RN, Capacitor, PWA/SW complexo, monorepo web+nativo — outros EPs ou quando SEO público / store exigirem.

## Antes → depois

| Antes | Depois |
|-------|--------|
| Sem stack FE Clozzy (só HTML/protótipos) | React 19 + Vite 6 + TS + React Router 7 + TanStack Query |
| Vite vs Next vs Expo em aberto | **Vite SPA** no EP01; Next só se capa pública SEO; Expo se app store |
| Auth cliente indefinido | Bearer + stores (`ClientUuid` / `Token` / `signedOut`) |

## Rollback

Remover este arquivo; ignorar a stack até nova ADR. Sem código de app ainda.
