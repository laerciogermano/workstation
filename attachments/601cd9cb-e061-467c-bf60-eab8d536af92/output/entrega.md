# Entrega — setup da aplicação frontend

## Feito
- App em [`clozzy/web/`](../../../clozzy/web/README.md): React 19 · Vite 6 · TS strict · React Router 7 · TanStack Query 5 · CSS modules
- Sessão (F01): `clientUuid`, JWT, `signedOut` (inclusive de outra aba), `POST /v1/sessions` único, retry em `401`
- Rotas F01–F05 como placeholders; `Button` e tokens da marca conforme [`components.md`](../../../clozzy/docs/components.md)

## Verificado
- `typecheck` · `lint` · `test` (8/8) · `build` ok · `npm audit` 0 vulnerabilidades
- Dev server no Chrome headless com API simulada: sessão abre e `/conta` renderiza ([`conta.png`](conta.png))
- **Não** testado contra a API real (ainda não há `clozzy/api`)

## Desvios
- Vitest 4 (o 3 tinha alertas críticos no `npm audit`)
- `RouterProvider` importado de `react-router`, não `/dom` (no Vitest o `/dom` duplica o pacote)
- Sem MSW no dev; só nos testes

## Pendente (card Implementacao)
- Demais componentes, telas F01–F05, reativação, limpeza de cache ao sair, CI e e2e
