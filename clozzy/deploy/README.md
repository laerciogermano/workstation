# Deploy — Clozzy

**URL:** https://clozzy.chat/ · https://www.clozzy.chat/ · https://clozzy.laerciogermano.com/  
**Host:** Contabo `185.250.37.82` · root `/opt/clozzy` · nginx site `clozzy-proto`  
**DNS Hostinger**
- zona `clozzy.chat`: A `@` → `185.250.37.82` (TTL 300); CNAME `www` → `clozzy.chat`
- zona `laerciogermano.com`: A `clozzy` → `185.250.37.82`
**Cert LE:** `clozzy.laerciogermano.com` (SAN: apex + www)  
**Nota:** hPanel só DNS. CDP Germano `:9230` para editar zona.

**Antes → depois (apex 2026-11-30):** parking A `@` `2.57.91.91` → Contabo `185.250.37.82`; nginx/`certbot --expand` com `clozzy.chat` + `www`. Rollback: A `@` → `2.57.91.91`; tirar os hostnames do `server_name`/cert; `nginx -t && systemctl reload nginx`.

| Path | Origem |
|---|---|
| `/` | [`../docs/site/`](../docs/site/README.md) |
| `/apresentacao/` | [`../docs/apresentacao/`](../docs/apresentacao/README.md) |
| `/wireframes/` | [`../docs/wireframes/`](../docs/wireframes/README.md) |
| `/prototipo-hifi/` | [`../docs/prototipo-hifi/`](../docs/prototipo-hifi/README.md) |
| `/prototipo-hifi/web/` | redireciona para `/prototipo-hifi/?ver=web` |
| `/prototipo/` | [`../docs/prototipo-v2/`](../docs/prototipo-v2/README.md) |
| `/marca/` | [`../marca/identidade-verde-letras-redondas/`](../marca/identidade-verde-letras-redondas/README.md) |

## Random Call (EP02)

| Arquivo | Vai para |
|---|---|
| [`nginx-clozzy.conf`](nginx-clozzy.conf) | proxy `/socket.io/` → API em `127.0.0.1:3000` (publicado pelo script) |
| [`turnserver.conf`](turnserver.conf) | coturn, instalação manual (o script não o publica) |

Este site ainda não publica a API nem a web do app: sem a API no VPS, `/socket.io/` responde 502.
Antes de abrir ao público: aferição de idade, fila de análise das denúncias e a decisão `all`/`relay`.

## Republicar

```bash
SSHPASS='…' bash deploy/publicar.sh
```

## Rollback

1. Restaurar `publicar.sh` / nginx anteriores e republicar  
2. Ou: hPanel → DNS `clozzy.chat` → A `@` de volta a `2.57.91.91` (ou excluir); DNS `laerciogermano.com` → excluir A `clozzy`; Contabo `rm /etc/nginx/sites-enabled/clozzy-proto /etc/nginx/sites-available/clozzy-proto; rm -rf /opt/clozzy; nginx -t && systemctl reload nginx`; `certbot delete --cert-name clozzy.laerciogermano.com`
