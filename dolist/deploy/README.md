# Deploy Contabo — scrape papelarias

**Host:** `77.216.233.161` · root `/opt/dolist`  
**CDP:** Chrome na VPS `:9222` (só localhost) · túnel SSH daqui  
**Progresso:** índice `http://77.216.233.161:8787/` (`index.html`; mapa em `/painel.html`; antigo em `/progresso.html`) · túnel local `http://127.0.0.1:8787/`

Status do badge: `rodando` = update recente; `lento` = scrape up mas cidade longa; `parado` = `running: false`.
Logs detalhados por fase (`maps`/`lista`/`scroll`/`email`) + bloco `workers` no `progresso.json`; painel atualiza a cada 2,5s. Horários em `America/Sao_Paulo`.

## Subir

```bash
SSHPASS='…' bash deploy/install-chrome.sh   # 1ª vez
SSHPASS='…' bash deploy/publicar.sh         # código (não sobrescreve resultados remotos)
SSHPASS='…' bash deploy/start-remote.sh     # Chrome+Xvfb + scrape + serve
```

`publicar.sh` sobe código; `resultados/` e `scrape/run.log` no Contabo são a fonte da verdade (não são apagados no rsync).

Scrape remoto: `--max-results 50` (antes 20). Para ampliar de novo sem perder lojas: backup de `resultados/`, arquivar `cidades_concluidas.txt`, esvaziar esse arquivo e `start-remote.sh`. URLs já em `lojas.jsonl` são puladas.

## Acesso CDP daqui (tela / inspect)

```bash
SSHPASS='…' bash deploy/tunnel-cdp.sh
# CDP local:  http://127.0.0.1:19222
# Progresso:  http://127.0.0.1:8787/
```

Abrir `chrome://inspect` → Discover network targets → `127.0.0.1:19222`.

## Parar remoto

```bash
SSHPASS='…' bash deploy/stop-remote.sh
```

## Antes → depois

- Antes: scrape só no Mac (`scrape/papelarias.mjs`, Chrome `:9222`).
- Depois: mesmos arquivos em `/opt/dolist`; Chrome Linux + Xvfb; CDP via túnel `19222→9222` (evita conflito com Chrome local). Chrome sob root usa `--no-sandbox`.
- **Antes → depois (`/`):** raiz abria `painel.html` → agora `index.html` (links das telas, CSVs e modelos em `email/`). Rollback: em `scrape/serve-progresso.mjs` voltar `rel = '/painel.html'`.
- **Mapa:** `painel.html` filtra Todas / Com e-mail / Com WhatsApp. Rollback: `git checkout c6ddb75d -- dolist/painel.html` e `publicar.sh`.
- **Scrape:** `--max-results 20` → `50`. Lojas já em `lojas.jsonl` não são reabertas. Rollback: `MAX_RESULTS=20 bash deploy/start-remote.sh`.
- Rollback: `stop-remote.sh`; rodar de novo no Mac com o Chrome local.
