# dolist

Coleta de papelarias e envio de e-mail de parceria.

## Telas

- Índice: [`index.html`](index.html) — `/` no servidor `scrape/serve-progresso.mjs`
- Mapa: [`painel.html`](painel.html)
- Envio: [`envio.html`](envio.html)
- Progresso antigo: [`progresso.html`](progresso.html)
- Municípios: [`mapa_municipios.html`](mapa_municipios.html)
- Modelos: [`email/comparar.html`](email/comparar.html) e os HTML em `email/`
- Volta ao índice: link `Início` em painel, envio, progresso, mapa e comparar.

Deploy: [`deploy/README.md`](deploy/README.md)

## Antes → depois

- `/` servia `painel.html`. Agora serve `index.html`.
- Rollback: em `scrape/serve-progresso.mjs`, `rel = '/painel.html'`.
