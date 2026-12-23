# dolist

Coleta de papelarias e envio de e-mail de parceria.

## Telas

- Índice: [`index.html`](index.html) — `/` no servidor `scrape/serve-progresso.mjs`
- Mapa: [`painel.html`](painel.html) — filtro Todas / Com e-mail / Com WhatsApp. WhatsApp = link `wa.me` no site ou celular (DDD + 9 + 8 dígitos); não é verificado.
- Envio: [`envio.html`](envio.html)
- Progresso antigo: [`progresso.html`](progresso.html)
- Municípios: [`mapa_municipios.html`](mapa_municipios.html)
- Modelos: [`email/comparar.html`](email/comparar.html) e os HTML em `email/`
- Volta ao índice: link `Início` em painel, envio, progresso, mapa e comparar.

Deploy: [`deploy/README.md`](deploy/README.md)

## Antes → depois

- `/` servia `painel.html`. Agora serve `index.html`.
- Rollback: em `scrape/serve-progresso.mjs`, `rel = '/painel.html'`.
- Mapa: legenda era tel+e-mail / pins. Agora filtra e-mail e WhatsApp. Rollback: `git checkout c6ddb75d -- dolist/painel.html` e republicar.
