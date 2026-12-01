# Clozzy — web (EP01 a EP05)

SPA em React 19, React Router 8, TanStack Query 5 e Vite 8. Como rodar: [`../README.md`](../README.md).

## Endereços

| Rota | Tela |
|------|------|
| `/` | EP01 F01 entrada · quem saiu · **EP02 Random Call** (tela provisória quando desligado) |
| `/conta` | F02 configurações |
| `/conta/foto` · `/conta/nome` · `/conta/tema` | F03 · F04 · F05 |
| `/conta/cracha` | F06 cartão |
| `/entrar/cracha` | F07 entrar com crachá |
| `/conta/sair` | F08 sair |

## No navegador

| Onde | O quê |
|------|-------|
| Memória | token de acesso · stream, par, mensagens, curtidas, modo da fila, localização e posição e tamanho do seu quadro |
| `localStorage` | `clozzy.deviceToken` · `clozzy.signedOut` · `clozzy.tema` (e `whitelabel.marca`, só pelo editor do catálogo) |

Web e API usam a mesma origem: o Vite faz proxy de `/v1`, `/health` e `/socket.io` (`API_ORIGIN`, padrão `http://localhost:3000`).
Câmera e microfone exigem `https` ou `localhost`. No celular use HTTPS na rede: com `.certs/cert.pem` e `.certs/key.pem`, o `npm run dev -- --host` sobe em `https://<IP-da-máquina>:5173/` (aceite o aviso do certificado de lab). Sem os arquivos, ou com `LAB_HTTPS=false`, volta a HTTP.
Shell mobile (como RoleGo / notinhas): viewport `user-scalable=no`, metas `apple-mobile-web-app-*`, CSS `touch-action: manipulation` + `overscroll-behavior: none`, e `installAppGestures` (anti pinch / double-tap / Ctrl+zoom). Antes → depois: só `width=device-width, initial-scale=1`. Reverter: `index.html`, `tokens.css`, `app-gestures.ts` e a chamada em `main.tsx`.
O gate de rosto (EP04) usa o `FaceDetector` do navegador ou o MediaPipe, com WASM e modelo (`features/random-call/models/`) servidos pela própria web.
`@mediapipe/tasks-vision` fica em `0.10.35`: a linha 1.x envia métricas ao Google.
Chaves no build: `VITE_FACE_GATE_ENABLED=false` desliga o gate · `VITE_CALL_PERSIST_UNDER_ACCOUNT=false` volta a encerrar a chamada ao abrir a Conta.
`npm run preview` serve o build com CSP e `Permissions-Policy`; a origem do armazenamento vem de `STORAGE_ORIGIN`.
Na publicação, o servidor precisa repetir esses cabeçalhos e devolver `index.html` para qualquer rota.

## Verificar

```bash
npm run typecheck && npm run lint && npm test && npm run build
npx playwright install chromium firefox webkit   # uma vez
npm run e2e        # exige o compose de ../api no ar e o ../api/.env
                   # Random Call: projetos random-call-chromium e random-call-firefox (câmera falsa), EP02 a EP05
npm run ds         # catálogo: http://localhost:5173/design-system.html
```

## Árvore

```text
src/
  app/               # rotas · SessionBootstrap · AppShell · queryClient · avisos
  features/account/  # telas (dados) · ui/ (views) · consultas · mutações · cartão · leitor de QR
  features/random-call/ # CallHost · tela · useRandomCall (estado) · signaling · peer · gate de rosto · localização · curtida
  shared/api/        # request · apiFetch (Bearer e nova sessão em 401) · tipos
  shared/auth/       # sessão e tokens
  shared/ui/         # design system
  shared/theme · shared/brand
  design-system/     # catálogo
e2e/                 # um arquivo por função · acessibilidade (axe)
```
