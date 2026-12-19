# Connect Max API

API publicada que expõe os **GETs de leitura** do [Portal do Franqueado](https://franqueado.conectmax.com/) em JSON, com autenticação por token de aplicação.

- **PRD:** [`docs/prd.md`](docs/prd.md)
- **Mapa GETs:** [`GETS.md`](GETS.md)
- **Diagrama de classes (tabelas):** [`docs/diagrama-classes.md`](docs/diagrama-classes.md)
- **OpenAPI:** [`openapi.yaml`](openapi.yaml) · UI `/docs`

## Produção (Contabo)

| Item | Valor |
|------|--------|
| URL | https://connect-max-api.laerciogermano.com |
| Docs | https://connect-max-api.laerciogermano.com/docs |
| Código | `/opt/connect-max-api` |
| Env | `/srv/connect-max-api/.env` |
| Unit | `connect-max-api` |
| Porta | `127.0.0.1:4182` |

Auth: `Authorization: Bearer <API_KEY>` ou `X-API-Key: <API_KEY>`.  
Públicos: `/health`, `/docs`, `/openapi.json`, `/openapi.yaml`, HTML de `/dashboard` e `/financeiro`. Demais rotas exigem chave (no Swagger: **Authorize**).  
**Antes:** `/dashboard` devolvia 401 (o HTML passava pelo mesmo gate da API). **Rollback:** tire `/dashboard` e `/financeiro` de `PUBLIC_PATHS` em `src/auth.js`.  
CORS: `Access-Control-Allow-Origin: *` (qualquer domínio).

**Isolamento:** só **ConnectMax Campinas** (`FRANQUIA_ID=9`). Query `franquia_id` / `id_franqueado*` é ignorada; `/db/*` só Campinas; pedido de outra unidade → 403.  
**Seção Pedidos:** browser em [`/pedidos`](https://connect-max-api.laerciogermano.com/pedidos) (`Accept: text/html`) — lista via `GET /db/pedidos`, itens via `GET /db/pedido-itens`. A chave fica no `sessionStorage` do browser; o JSON `GET /pedidos` não muda. **Rollback:** remover `pedidos.html` e `wantsHtml` em `src/index.js`.  
**Extração (portal):** a partir da pág. 1 (mais novos), ordenado último→primeiro, teto `EXTRACT_LIMIT` (default **50**) — sem varredura/paginação exposta.

## Local

```bash
cp .env.example .env   # preencher API_KEY + USER/PASS portal
npm install
npm start              # http://127.0.0.1:4182
```

## Deploy

```bash
HOST=77.216.233.161 SSHPASS='…' API_KEY='…' ./deploy/deploy-contabo.sh
```

## Caminho inverso

- Host atual: `77.216.233.161` + A `connect-max-api` na zona `laerciogermano.com`. Antes (2026-12-15): wildcard `*` → `185.250.37.82` (offline). Rollback DNS: apagar esse A no hPanel
- Parar: `systemctl stop connect-max-api`
- Remover site: `rm /etc/nginx/sites-enabled/api-conectmax`; `certbot delete --cert-name connect-max-api.laerciogermano.com`; reload nginx
- Apagar código/env: `rm -rf /opt/connect-max-api /srv/connect-max-api`
- Antes (sem teto / multi-franquia no `/db`): sem `EXTRACT_LIMIT` e `franquiaId(q)` aceitava `?franquia_id=` — voltar ao commit anterior ou remover `src/franquia.js` + `capExtract`
- Lab anterior sem auth: [`../portal-api/README.md`](../portal-api/README.md)
