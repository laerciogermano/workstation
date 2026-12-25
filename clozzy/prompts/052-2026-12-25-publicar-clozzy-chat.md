# 052 — Publicar a nova versão em clozzy.chat

- **Data:** 2026-12-25
- **Projeto:** Clozzy

## Prompt original

```text
suba a nova versao do clozzy em clozzy.chat
```

## Interpretação

- Publicar o app 1.6.0 (SPA + API) em https://clozzy.chat/ no Contabo `77.216.233.161`.
- O apex estava em 404: o site `clozzy-chat` só devolvia 404 e a SPA/API não tinham sido republicadas depois da troca de host.
- Ligar as áreas novas (`FEATURES`) da 1.6.0. `PAYMENT_PROVIDER` vazio em produção.

## O que foi feito

- `publicar-app.sh` passou a usar o Contabo `77.216.233.161`. O nginx do app usa o cert `clozzy.chat`. O placeholder `clozzy-chat` (404) saiu do ar.
- SPA 1.6.0 em `/opt/clozzy/app`, API `clozzy-api` em `:3010`, Postgres `:5433`, MinIO `:9002`.
- `.env` de produção com as áreas novas ligadas e `PAYMENT_PROVIDER` vazio.
- https://clozzy.chat/ responde 200; `/health/live`, `/v1/features` e o Feed conferidos.
