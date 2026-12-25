# Deploy — Clozzy

| URL | O quê |
|---|---|
| **https://clozzy.chat/** | App (SPA + API + Random Call) |
| https://www.clozzy.chat/ | redireciona para o apex |
| https://clozzy.laerciogermano.com/ | Site estático (home · wireframes · hi-fi · marca) |

**Host:** Contabo `77.216.233.161`  
**DNS Hostinger:** zona `clozzy.chat` A `@` → `77.216.233.161` (TTL 300); CNAME `www` → `clozzy.chat` · zona `laerciogermano.com` A `clozzy` → `77.216.233.161`  
**Cert LE:** `clozzy.laerciogermano.com` (site estático) · `clozzy.chat` (SAN: www; app)  
**Nota:** hPanel só DNS. CDP Germano `:9230` para editar zona.

**Antes → depois (host, 2026-12-10):** `185.250.37.82` sem SSH/HTTP → `77.216.233.161`. DNS A `clozzy` e A `@` de `clozzy.chat` foram para o IP novo. No 77 estão o site estático (`clozzy-proto`) e o certificado de `clozzy.chat` (a SPA/API não foi republicada; o apex responde 404). Rollback: se `185.250.37.82` voltar, A de volta para esse IP; no 77, `rm` os sites `clozzy-proto` e `clozzy-chat` e `nginx -t && systemctl reload nginx`.

**Antes → depois (app 1.6.0, 2026-12-25):** apex 404 (`clozzy-chat`) → SPA `/opt/clozzy/app` + API `:3010` + Postgres `:5433` + MinIO `:9002`. nginx do app usa o cert `clozzy.chat`. `publicar-app.sh` aponta para `77.216.233.161`. Rollback: `rm` o site `clozzy-app`, religar `clozzy-chat`, `systemctl stop clozzy-api`, `nginx -t && systemctl reload nginx`.

**Antes → depois (republicar working tree, 2026-12-25 noite):** bundle `index-D7rcBy1R.js` → `index-tJUvd7Je.js` (Random Call só aleatório; nome abre o perfil). Rollback: republicar o dist anterior ou `git checkout` do commit anterior + `bash deploy/publicar-app.sh`.

**Antes → depois (app em clozzy.chat, 2026-11-30):** apex servia o site estático → SPA em `/opt/clozzy/app` + API `:3010` + MinIO `:9002`. Rollback: tirar `clozzy-app` do nginx, apontar de novo o apex no `clozzy-proto`, `systemctl stop clozzy-api`.

## App (`clozzy.chat`)

| Peça | Onde |
|---|---|
| SPA | `/opt/clozzy/app` |
| API | `/opt/clozzy-api` · systemd `clozzy-api` · `127.0.0.1:3010` |
| Postgres | Docker `clozzy-app` · `127.0.0.1:5433` |
| MinIO | Docker · `127.0.0.1:9002` · público via `/s3/` |
| Segredos | `/srv/clozzy/.env` |
| nginx | [`nginx-clozzy-app.conf`](nginx-clozzy-app.conf) |

```bash
SSHPASS='…' bash deploy/publicar-app.sh
```

**Áreas novas (1.6.0):** o `.env` de produção leva `FEATURES=profile,direct,content,commerce,rooms,calls,lives,randomlike,assistant`. `PAYMENT_PROVIDER` fica vazio: a simulação libera conteúdo sem cobrar. Pendências em [`../docs/documento-tecnico/epicos-06-36.md`](../docs/documento-tecnico/epicos-06-36.md). O nginx aceita 26 MB e descarta `X-Geo-Country` do cliente.

`RANDOM_CALL_ENABLED=true` no `.env` do servidor. Pessoas próximas e Curtir pedem `NEARBY_CALL_ENABLED=true` e `CALL_LIKE_ENABLED=true`. Sem coturn (`TURN_HOST` vazio), a chamada só conecta na mesma rede. `/socket.io/` sem API no ar responde 502.

## Site estático (`clozzy.laerciogermano.com`)

| Path | Origem |
|---|---|
| `/` | [`../docs/site/`](../docs/site/README.md) |
| `/apresentacao/` | [`../docs/apresentacao/`](../docs/apresentacao/README.md) |
| `/wireframes/` | [`../docs/wireframes/`](../docs/wireframes/README.md) |
| `/prototipo-hifi/` | [`../docs/prototipo-hifi/`](../docs/prototipo-hifi/README.md) |
| `/prototipo/` | [`../docs/prototipo-v2/`](../docs/prototipo-v2/README.md) |
| `/marca/` | [`../marca/identidade-verde-letras-redondas/`](../marca/identidade-verde-letras-redondas/README.md) |

```bash
SSHPASS='…' bash deploy/publicar.sh
```

## Rollback

1. App: `systemctl stop clozzy-api`; `rm /etc/nginx/sites-enabled/clozzy-app`; `ln -sfn /etc/nginx/sites-available/clozzy-chat /etc/nginx/sites-enabled/clozzy-chat`; `nginx -t && systemctl reload nginx`; opcional `docker compose -f /opt/clozzy-stack/docker-compose.yml down`  
2. DNS: hPanel → A `@` de `clozzy.chat` e A `clozzy` de `laerciogermano.com` → `185.250.37.82` (só se esse host voltar; antes disso o IP era `2.57.91.91`)  
3. Site: restaurar nginx antigo e republicar; ou apagar `clozzy-proto` + `/opt/clozzy`
