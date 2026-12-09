# Deploy Contabo — marketing.conectmax.email

| Item | Valor |
|------|--------|
| URL | https://marketing.conectmax.email |
| Host | Contabo VPS `77.216.233.161` (Ubuntu 26.04) |
| Código | `/opt/email-marketing` |
| Env | `/srv/email-marketing/.env` (não versionado) |
| Units | `email-marketing-api` · `email-marketing-worker` |
| Porta | `127.0.0.1:4000` |
| Postgres | Postgres 18 local (apt) · DB `email_marketing`, role `email_marketing` |
| SMTP | Mailcow `mail.conectmax.email:587` · `marketing@conectmax.email` (host `185.250.37.82`) |
| DNS | Hostinger A `marketing` → `77.216.233.161` (TTL 300) |

## Host novo (primeira vez)

O script não prepara host vazio. Antes de rodar:

```bash
apt-get install -y nginx certbot python3-certbot-nginx postgresql rsync
# Node 22 (NodeSource setup_22.x)
sudo -u postgres psql -c "create role email_marketing login password '…'"
sudo -u postgres psql -c "create database email_marketing owner email_marketing"
# criar /srv/email-marketing/.env (DATABASE_URL com role email_marketing) — o script não sobrescreve
```

O script usa o role `connectmax` só ao criar o `.env` do zero; no host novo o `.env` é criado à mão.

## Subir / atualizar

```bash
# senha root em credenciais.md § root@77…
HOST=77.216.233.161 SSHPASS='…' OP_PASS='senha-operador-12+' \
  ./deploy/deploy-contabo.sh
```

`OP_PASS` só é usado no seed se informado; `.env` existente não é sobrescrito.
O Certbot do script só roda se o DNS já apontar para `HOST`; se falhar, emitir depois com `certbot --nginx -d marketing.conectmax.email --redirect`.

**Antes → depois:** host `185.250.37.82` (Postgres em Docker `/opt/postgres`) → host `77.216.233.161` (Postgres local). DNS A `marketing`: `185.250.37.82` → `77.216.233.161`.  
**Rollback:** A `marketing` de volta para `185.250.37.82` na Hostinger (só se o host voltar); `systemctl stop email-marketing-api email-marketing-worker`; `rm` site nginx `marketing-conectmax`; `certbot delete --cert-name marketing.conectmax.email`; opcional `dropdb email_marketing`.

**Pendência (2026-12-09):** `185.250.37.82` está fora do ar (ping/HTTP/SSH/SMTP sem resposta). Sem ele, Mailcow e SMTP estão indisponíveis e o worker não envia.
