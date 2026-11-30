# Clozzy — web (EP01)

SPA em React 19, React Router 8, TanStack Query 5 e Vite 8. Como rodar: [`../README.md`](../README.md).

## Endereços

| Rota | Tela |
|------|------|
| `/` | F01 entrada · tela provisória · quem saiu |
| `/conta` | F02 configurações |
| `/conta/foto` · `/conta/nome` · `/conta/tema` | F03 · F04 · F05 |
| `/conta/cracha` | F06 cartão |
| `/entrar/cracha` | F07 entrar com crachá |
| `/conta/sair` | F08 sair |

## No navegador

| Onde | O quê |
|------|-------|
| Memória | token de acesso |
| `localStorage` | `clozzy.deviceToken` · `clozzy.signedOut` · `clozzy.tema` (e `whitelabel.marca`, só pelo editor do catálogo) |

Web e API usam a mesma origem: o Vite faz proxy de `/v1` e `/health` (`API_ORIGIN`, padrão `http://localhost:3000`).
`npm run preview` serve o build com CSP e `Permissions-Policy`; a origem do armazenamento vem de `STORAGE_ORIGIN`.
Na publicação, o servidor precisa repetir esses cabeçalhos e devolver `index.html` para qualquer rota.

## Verificar

```bash
npm run typecheck && npm run lint && npm test && npm run build
npx playwright install chromium firefox webkit   # uma vez
npm run e2e        # exige o compose de ../api no ar e o ../api/.env
npm run ds         # catálogo: http://localhost:5173/design-system.html
```

## Árvore

```text
src/
  app/               # rotas · SessionBootstrap · AppShell · queryClient · avisos
  features/account/  # telas (dados) · ui/ (views) · consultas · mutações · cartão · leitor de QR
  shared/api/        # request · apiFetch (Bearer e nova sessão em 401) · tipos
  shared/auth/       # sessão e tokens
  shared/ui/         # design system
  shared/theme · shared/brand
  design-system/     # catálogo
e2e/                 # um arquivo por função · acessibilidade (axe)
```
