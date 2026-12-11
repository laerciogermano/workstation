# Deploy — Eternos Mutáveis

**URL:** https://eternosmutaveis.com/ · https://www.eternosmutaveis.com/ · https://eternos-mutaveis.laerciogermano.com/  
**Host:** Contabo `77.216.233.161` · root `/opt/eternos-mutaveis` · nginx [`nginx-eternos-mutaveis.conf`](nginx-eternos-mutaveis.conf)  
**DNS Hostinger**
- zona `eternosmutaveis.com`: A `@` → `77.216.233.161` (TTL 300); CNAME `www` → `eternosmutaveis.com`
- zona `laerciogermano.com`: A `eternos-mutaveis` → `77.216.233.161`
**Cert LE:** `eternosmutaveis.com` (SAN: www + `eternos-mutaveis.laerciogermano.com`)  
**Nota:** hPanel só DNS (sem plano de hospedagem). CDP Germano `:9230` para editar zona.

**Antes → depois (host, 2026-12-10):** `185.250.37.82` sem SSH/HTTP → `77.216.233.161`. DNS A `@` e A `eternos-mutaveis` foram para o IP novo. Cert passou de `eternos-mutaveis.laerciogermano.com` para `eternosmutaveis.com`. Rollback: se `185.250.37.82` voltar, A de volta para esse IP; no 77, `rm` o site `eternos-mutaveis` e `/opt/eternos-mutaveis`, `certbot delete --cert-name eternosmutaveis.com`, `nginx -t && systemctl reload nginx`.

**Antes → depois (apex 2026-11-20):** parking A `@` `2.57.91.91` → Contabo `185.250.37.82`; nginx/`certbot --expand` com `eternosmutaveis.com` + `www`. Rollback: A `@` → `2.57.91.91`; tirar os hostnames do `server_name`/cert; `nginx -t && systemctl reload nginx`.

## Republicar (todas as versões, com seletor)

```bash
SSHPASS='…' bash deploy/publicar.sh      # Contabo 77
```

`deploy/_montar_site.py` monta `/tmp/eternos-mutaveis-deploy`: `index.html` = 5.0 e `v5.html` … `v1.html` (de `livro-v5.html` … `livro-v1.html`), cada página com o seletor "Versão X ▾" no canto superior esquerdo, mais só os arquivos referenciados. Para incluir uma versão nova, gere `livro-vN.html` e acrescente-a em `VERSOES` no script.

Rollback para a 3.0 sozinha: `cp livro-v3.html /tmp/x/index.html` + arquivos referenciados e o mesmo rsync.

## Rollback

1. hPanel → DNS `eternosmutaveis.com` → A `@` de volta a `185.250.37.82` (só se esse host voltar; antes disso era `2.57.91.91`); DNS `laerciogermano.com` → A `eternos-mutaveis` no mesmo IP, ou excluir
2. No Contabo `77.216.233.161`: `rm /etc/nginx/sites-enabled/eternos-mutaveis /etc/nginx/sites-available/eternos-mutaveis; rm -rf /opt/eternos-mutaveis; nginx -t && systemctl reload nginx`
3. `certbot delete --cert-name eternosmutaveis.com`
