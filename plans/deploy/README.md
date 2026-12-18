# Deploy — plans.laerciogermano.com

**URL:** https://plans.laerciogermano.com/  
**Host:** Contabo `77.216.233.161` · root `/opt/plans` · nginx site `plans`  
**DNS:** Hostinger (zona `laerciogermano.com`) · A `plans` → `77.216.233.161` (o wildcard `*` ainda aponta `185.250.37.82`)  
**Conteúdo:** [`../prototipo/`](../prototipo/)

> Pedido: `plans.lesgerman.com`. `lesgerman.com` / `lesgermano.com` **não** estão na conta Hostinger Germano. Publicado em `plans.laerciogermano.com`. nginx já lista `plans.lesgerman.com` se o domínio for registrado depois.

**Antes → depois (host, 2026-12-17):** `185.250.37.82` sem resposta → protótipo em `77.216.233.161`. `publicar.sh` default `HOST` = 77; sobe nginx `:80` e só instala o conf com `:443` depois do cert. Certbot roda se `dig @8.8.8.8` de `plans.laerciogermano.com` já for esse IP.

**Rollback:** A `plans` de volta para `185.250.37.82` (só se esse host voltar) ou excluir o A (cai no wildcard morto). No 77: `rm /etc/nginx/sites-enabled/plans /etc/nginx/sites-available/plans; rm -rf /opt/plans; nginx -t && systemctl reload nginx`; `certbot delete --cert-name plans.laerciogermano.com`. `HOST=185.250.37.82 bash deploy/publicar.sh` se o 185 voltar.

## Republicar

```bash
SSHPASS='…' bash deploy/publicar.sh
```

## Galeria vazia (só hero + Temas)

Causa: `const FLOWS = [ … ];` fechado como `};` → `SyntaxError` e o script para antes de `buildGallery()`.

**Antes → depois:** `};` após o último fluxo → `];`.

**Voltar:** restaurar o `index.html` do commit anterior em `/opt/plans` (ou republicar o artefato antigo).

## Fluxograma · zoom

No canvas (T-36): **scroll** = zoom in/out no cursor; **arrastar o fundo** = pan; botões `−` / `%` / `+` e ajustar à tela. Estado em `DVIEW` (`plans/prototipo/index.html`).

**Antes → depois:** `.dcanvas` só com `overflow:auto` (sem zoom) → transform em `.dworld` + wheel/pan.

**Voltar:** remover `DVIEW` / listeners de wheel-pan e restaurar `overflow:auto` no `.dcanvas`.

## Copiloto · painel direito

Não é visão do dock: ícone `message-square` no `.tb` → `COPILOT.open` + `copilotPanel()` à direita (abas `COPILOT.tabs`). T-60/T-61. Visões **Estados** (`v: "estados"`, T-70) e **Metas** (`v: "metas"`, T-80) no dock.

**Antes → depois:** Chat como item do menu → copiloto lateral + Estados/Metas no transversal.

**Voltar:** devolver `chat` em `VIEWS`; remover `estados`/`metas`/`copilotPanel`/`.body.copilot-on`.

## Gantt · só calendário + dock

- Gantt sem modo Estado / `gm` / marcas e0…eN (T-37 removido).
- Menu transversal: `.vdock` absoluto no centro inferior de `.content`.

**Antes → depois:** Calendário + Estado (FOP) no Gantt → só calendário; estados na visão `estados`.

**Voltar:** restaurar `gm`/`T-37`/`ganttFopStates` no histórico git.

## Explorar · Planos + Estados

- Seção **Planos**: ícone `circle`; árvore de atividades/arquivos.
- Seção **Estados**: ícone `box` (cubo); lista de outs (nome + ref); clique → visão Estados (T-06).

**Antes → depois:** uma árvore de arquivos → duas seções (Planos / Estados) com formas distintas.

**Voltar:** árvore única com ícones folder/file-text.

## Estados · o que existe

- Ícone dock: `box`. Árvore L→R; **sem** painel `state.json`.
- Sob `root`: planos (círculo); outs viram folhas (cubo).
- Zoom/pan: `ZVIEWS.estados`. T-70.

**Antes → depois:** grid árvore + JSON → só árvore; ícone `dice-5` → `box`.

**Voltar:** coluna `.ejson` + `jsonStateTree` / ícone `dice-5` no histórico git.

## Metas · o que se deseja

- Ícone dock: `target`. Mesma árvore dos Estados; folhas = alvo (`GOALS`) + “hoje” = ref atual.
- Zoom/pan: `ZVIEWS.metas`. T-80.

**Antes → depois:** só Estados → Estados (atual) + Metas (desejado).

**Voltar:** remover `metas` de `VIEWS` / `ZVIEWS` / `FLOWS` / `GOALS`.

## Flow · plano cartesiano (FOP)

Flow: eixo/divisória por etapa; **□ entrada e □ saída em cima da linha**; nome da task **abaixo** da linha. Esquerda = atividade + responsável. Grade de passos no eixo x. Sem setas SVG.

**Antes → depois:** barra Gantt com □ laterais → □ na divisória + label abaixo (cartesiano).

**Voltar:** `.funit` em grid `auto 1fr auto` com `.fmid` colorido.

## Zoom/pan · Gantt · Flow · Árvore · Estados · Metas · Fluxograma

Mesmo padrão: `ZVIEWS[key]` + `.zcanvas` / `.zworld` + toolbar `zzoom-*`. Scroll = zoom no cursor; arrastar fundo = pan; − / % / + / ajustar.

Fluxograma: sem sticky “Onboarding Acme”, sem select de plano e sem “Executar via IAs” na barra.

**Antes → depois:** só Fluxograma → seis visões com zoom (incl. Estados e Metas); sticky/plan/run na barra → removidos do diagram.

**Voltar:** `DVIEW` só no diagram; restaurar sticky + acts de plan/run no `bar()`.
