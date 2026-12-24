# Deploy Contabo — Connect Max API

| Item | Valor |
|------|--------|
| URL | https://connect-max-api.laerciogermano.com |
| Docs | https://connect-max-api.laerciogermano.com/docs |
| Código | `/opt/connect-max-api` |
| Env | `/srv/connect-max-api/.env` |
| Unit | `connect-max-api` |
| Porta | `127.0.0.1:4182` |
| DNS | A `connect-max-api` → `77.216.233.161` (wildcard `*` ainda em `185.250.37.82`, offline) |

## Subir / atualizar

```bash
HOST=77.216.233.161 SSHPASS='…' API_KEY='…' ./deploy/deploy-contabo.sh
```

Só código + telas `/processos` e `/sync` + `scripts/` (sem `.env`/nginx): `./deploy/atualizar-backend.sh`. **Antes:** o script não copiava `sync.html` nem `scripts/`. **Rollback:** o backup em `/var/backups/connect-max-api/` do próprio script.

Só o HTML da tela, depois que `PUT /processos` já estiver no ar: na própria [`/processos`](https://connect-max-api.laerciogermano.com/processos), **Exportar HTML** baixa o arquivo e **Deploy** publica outro (chave da API). Backup em `/opt/connect-max-api/.processos-backups/`. **Antes:** qualquer mudança na tela ia no `atualizar-backend.sh`. **Rollback:** copiar o backup para `/opt/connect-max-api/processos.html`.

Credenciais do portal: lidas de `~/.config/conectmax-franqueado/credentials.env` se não vierem em env.

Env útil em `/srv/connect-max-api/.env`: `FRANQUIA_ID=9`, `FRANQUIA_NOME=Campinas`, `EXTRACT_LIMIT=50`.

**Antes → depois (host, 2026-12-15):** `185.250.37.82` sem SSH/HTTP; o wildcard `*` ainda aponta para ele, então `connect-max-api` não abria. Agora A específico `connect-max-api` → `77.216.233.161` (hPanel, zona `laerciogermano.com`) e a API sobe nesse host.  
**Rollback:** no hPanel, apague o A `connect-max-api` (volta o wildcard morto) ou aponte de novo para `185.250.37.82` se esse host voltar. No 77: `systemctl stop connect-max-api`; `rm` site nginx `api-conectmax`; `certbot delete --cert-name connect-max-api.laerciogermano.com`; apagar `/opt/connect-max-api` e `/srv/connect-max-api`.
