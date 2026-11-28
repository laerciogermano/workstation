# Clozzy — web

SPA do EP01 Conta. Stack: [`../docs/frontend/tecnologia.md`](../docs/frontend/tecnologia.md) · componentes: [`../docs/components.md`](../docs/components.md) · API: [`../docs/backend/endpoints-conta-simplificada.md`](../docs/backend/endpoints-conta-simplificada.md).

## Rodar

Node 22+.

```bash
cd clozzy/web
npm install
cp .env.example .env   # VITE_API_BASE_URL
npm run dev            # http://localhost:5173
```

`npm run typecheck` · `npm run lint` · `npm test` · `npm run build`

- Sem a API no ar, a tela mostra “Não deu para entrar.” (a API precisa liberar CORS para a origem web).
- `clientUuid` usa `crypto.randomUUID()`: abrir por HTTPS ou localhost.
- Publicação: o servidor precisa devolver `index.html` para qualquer rota.

## Árvore

```text
src/
  app/               # providers, rotas, AppShell, SessionBootstrap
  features/account/  # telas F01–F05 (placeholders)
  shared/api/        # http, apiFetch (Bearer + retry em 401), tipos
  shared/auth/       # clientUuid · token · signedOut · sessão
  shared/ui/         # tokens da marca, Button
  test/              # MSW
```

## Pendente (card Implementacao)

- Primitivos `Avatar`, `ListRow`, `Text`, `Skeleton`, `UuidLabel`, `TopBar`, `Notice`
- Compostos `ConfirmSheet`, `AvatarEditor`, `TabBar`/`Rail`
- Telas F01–F05: hoje o `SessionBootstrap` mostra um aviso próprio para “saiu” e para erro; trocar pela `SessionScreen`, com reativar (`reactivate: true`)
- Limpar o cache do Query após sair, desativar ou excluir
- CI e e2e (Playwright)
