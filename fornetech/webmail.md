# Webmail Fornetech

Roundcube em https://webmail.fornetech.com.br

- Contabo `185.250.37.82`
- Compose: `/opt/roundcube-fornetech` (imagem `roundcube/roundcubemail`, SQLite em `./db`)
- IMAP `ssl://mail.fornetech.com.br:993` · SMTP `tls://mail.fornetech.com.br:587` · Sieve `4190`
- Nginx `sites-available/webmail-fornetech` → `127.0.0.1:8088`
- DNS Hostinger: A `webmail` → `185.250.37.82`
- Login: usuário `@fornetech.com.br`. Se vier só o local-part, o domínio é acrescentado.
- Marca: `/var/www/fornetech-brand/` (logo e favicon). Cores no plugin `fornetech_brand`.

O painel Mailcow/SOGo continua em https://mail.fornetech.com.br/

## Voltar atrás

```bash
cd /opt/roundcube-fornetech && docker compose down
rm /etc/nginx/sites-enabled/webmail-fornetech
nginx -t && systemctl reload nginx
certbot delete --cert-name webmail.fornetech.com.br
```

Apagar o A `webmail` na zona `fornetech.com.br`. As caixas no Mailcow não mudam.
