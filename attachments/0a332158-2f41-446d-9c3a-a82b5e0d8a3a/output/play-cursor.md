# Play → Cursor

**id:** `0a332158-2f41-446d-9c3a-a82b5e0d8a3a`

## O que

Play com responsável **Cursor** abre o app local no projeto e cola o pedido no chat (deeplink). Não executa sozinho.

## Como

1. Responsável `type: ai` com `cursor` no id/nome (`assignees.json` / padrão do projeto)
2. Client ≥ **0.3.0**
3. ▶ no card → `plans-play cursor <id>`
4. Client: `open -a Cursor <projeto>` + `cursor://anysphere.cursor-deeplink/prompt?text=<pedido fixo>`

## Arquivos

- `packages/domain/src/play.ts` — agente `cursor`, `PLAY_MIN_CLIENT [0,3]`
- `packages/domain/src/format.ts` — `DEFAULT_ASSIGNEES` + cursor
- `apps/client/internal/exec/play*.go` — deeplink + open por SO
- `apps/web/src/features/PlayButton.tsx` — copy Cursor
- `apps/client` versão `0.3.0`

## Rollback

Remover `cursor` de `PLAY_AGENTS` / `playAgents` / assignees; client `0.2.0` e `PLAY_MIN_CLIENT [0,2]`.
