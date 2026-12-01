# Clozzy — web

SPA do EP01 Conta. Stack: [`../docs/frontend/tecnologia.md`](../docs/frontend/tecnologia.md) · componentes: [`../docs/components.md`](../docs/components.md) · API: [`../docs/backend/endpoints-conta-simplificada.md`](../docs/backend/endpoints-conta-simplificada.md) · plano: [`../implementation-plan/EP-01-conta-simplificada.md`](../implementation-plan/EP-01-conta-simplificada.md).

## Rodar

Node 22+.

```bash
cd clozzy/web
npm install
cp .env.example .env   # VITE_API_BASE_URL=http://localhost:3000
npm run dev            # http://localhost:5173
```

`npm run typecheck` · `npm run lint` · `npm test` · `npm run build`

- Sem a API no ar, a tela mostra “Não deu para entrar.” (a API precisa liberar CORS para a origem web).
- `clientUuid` usa `crypto.randomUUID()`: abrir por HTTPS ou localhost.
- Publicação: o servidor precisa devolver `index.html` para qualquer rota.

## Árvore

```text
src/
  app/               # providers, rotas, AppShell, SessionBootstrap, queryClient
  features/account/  # F01–F05 · api · badge
  shared/api/        # http, apiFetch (Bearer + retry em 401), tipos
  shared/auth/       # clientUuid · token · signedOut · signIn({ reactivate })
  shared/ui/         # tokens · Button · Avatar · ListRow · Text · Skeleton ·
                     # UuidLabel · TopBar · Notice · ConfirmSheet · AvatarEditor · TabBar/Rail
  test/              # MSW + polyfill dialog
```

## Antes → depois

| Antes | Depois |
|-------|--------|
| Telas placeholder | F01–F05 conforme `components.md` (TSK-010…015) |
| `signIn()` só limpa `signedOut` | `signIn({ reactivate })` abre sessão; D10–D12 |
| Gate com UI inline | Gate usa `SessionScreen` + `ConfirmSheet` reativar |

## Pendente

- TSK-016: Playwright e2e + CI (`.github/workflows/clozzy.yml`)

## Rollback

`git revert` do commit desta implementação web; scaffold permanece utilizável.
