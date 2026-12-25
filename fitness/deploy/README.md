# Deploy — fitness.laerciogermano.com

**URL:** https://fitness.laerciogermano.com/ · sistema https://fitness.laerciogermano.com/sistema/  
**Host:** Contabo `77.216.233.161` · protótipo `/opt/fitness` · app `/opt/fitness-src` (API) + `/opt/fitness-app/sistema` (SPA) · env `/srv/fitness/.env` · unit `fitness-api` (`127.0.0.1:3334`) · Postgres 18 local db `fitness` · nginx site `fitness`  
**DNS:** Hostinger (zona `laerciogermano.com`) · A `fitness` → `77.216.233.161` (o wildcard `*` ainda aponta `185.250.37.82`)  
**Conteúdo:** [`prototipos/v1/`](../prototipos/v1/) em `/` · [`app/`](../app/README.md) em `/sistema/` (`/v1` e `/health` → API)

**Antes → depois (sistema, 2026-12-25):** app só em localhost → SPA `/sistema/` + API `:3334` + Postgres `fitness`. Rollback: `systemctl disable --now fitness-api`; `rm /etc/systemd/system/fitness-api.service`; `rm -rf /opt/fitness-app /opt/fitness-src /srv/fitness`; `sudo -u postgres psql -c 'DROP DATABASE fitness; DROP ROLE fitness;'`; restaurar [`nginx-fitness.conf`](nginx-fitness.conf) sem `/sistema` `/v1` `/health` e `bash deploy/publicar.sh`.
**Health após restart:** o script espera até 10 s o `/health/ready` (antes: `sleep 1` e abortava). Rollback: voltar `sleep 1` em [`publicar-sistema.sh`](publicar-sistema.sh).
**Peso só na medição (2026-12-25):** produção recebeu migrations `004_weight.sql` e `005_weight_from_measurements.sql`; cadastro sem peso; Hoje pede a primeira medição. Rollback: `publicar-sistema.sh` com o código anterior às migrations 004/005 (não desfaz o SQL sozinho).

**Antes → depois (host, 2026-12-17):** `185.250.37.82` sem resposta → protótipo em `77.216.233.161`. `publicar.sh` default `HOST` = 77; sobe nginx `:80` e só instala o conf com `:443` depois do cert. Certbot roda se `dig @8.8.8.8` de `fitness.laerciogermano.com` já for esse IP (o resolver da VPS pode ficar com o A antigo em cache).  
**Rollback:** A `fitness` de volta para `185.250.37.82` (só se esse host voltar) ou excluir o A (cai no wildcard morto). No 77: `rm /etc/nginx/sites-enabled/fitness /etc/nginx/sites-available/fitness; rm -rf /opt/fitness; nginx -t && systemctl reload nginx`; `certbot delete --cert-name fitness.laerciogermano.com`. `HOST=185.250.37.82 bash deploy/publicar.sh` se o 185 voltar.

**Temas (v1):** 13 — padrão **Pista** (`data-theme="pista"` / `localStorage` `ft-theme` fallback). Também: Cobalto, Preto, Lima, Zona, Volt, Next, Esmeralda, Forja, Giz, Sálvia, Musgo, Neon. Voltar ao Cobalto: `getTheme`/`html` → `cobalto` + `publicar.sh`.
**Temas (app, 2026-12-25):** padrão **Pista**; o claro é **Giz e tijolo**. Também: Preto, Lima. Antes: padrão Cobalto. Rollback: `theme.ts`/`index.html`/`app.css` → `cobalto` + `publicar-sistema.sh`.

**UI (2026-11-16):** cartões/botões secundários sem contorno (`--ft-edge: transparent`); separação só por tom (`--ft-line-2` / `--ft-raise`), no padrão Clozzy. Rollback: restaurar `border: … var(--ft-line)` nos seletores `.card`/`.btn.s`/`.opt`/etc. e republicar; cache-bust em `index.html` (`?v=`).

**Dieta · Comi:** botão selected = `--ft-ok` (laranja nos temas Pista/Giz); card `.meal.done` = cinza `--ft-line-2` (sem tint laranja). Voltar card: `color-mix(… ft-ok 7%, surface)`.

**F-05 meta-card:** fundo `--ft-surface` sem borda; déficit tipografia `--ft-kc` (chip + kcal + diff); superávit `--ft-act`. Antes: fill laranja/azul ou borda `--ft-line-strong`. Voltar fill: `background: var(--ft-kc); color: #fff`.

**Onboarding por seção (PRD v1.3):** `S.gates` {hoje,dieta,treino,corpo}; 1ª entrada em cada aba → F-02…06 / F-20 / F-07 / F-08. Antes: `onboarded` monolítico + `GATED`. Voltar: restaurar gate único em `nav()`.

**Corpo · menu + métrica:** sheet `corpo-menu` (avaliação / métrica / foto); `F-44` + `S.customMeasures` / `MEASURE_PRESETS`. Voltar: só `+` → F-40; sem custom.

**F-03 `.opt.on`:** fundo `--ft-ok-soft` + texto `--ft-ok`/`--ft-ok-deep` (família Comi). Antes: só `border` `--ft-act`. Voltar: `border-color: var(--ft-act)` sem fill.

## Republicar

```bash
SSHPASS='…' bash deploy/publicar.sh
SSHPASS='…' bash deploy/publicar-sistema.sh
```
