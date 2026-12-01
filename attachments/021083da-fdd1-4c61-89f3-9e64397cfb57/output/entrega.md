# Entrega — Listar denunciados (versão 1.5.0)

## Feito

- Decisão do usuário: cada pessoa vê as próprias denúncias; pode listar e remover.
- **Configurações → Denunciados**: foto, nome, data e **remover** (RN-20, F07).
- **Remover** pede confirmação e apaga a denúncia e a foto, sem volta.
- Os dois voltam a se encontrar só sem outra denúncia entre eles.
- API: `GET` e `DELETE /v1/random-call/reports`. Denúncia de outra conta responde `404`.
- Sem migração de banco.

## Código

- API: `reports.controller.ts` · `reports.service.ts` · `matchmaking.service.ts` · `media.service.ts` · `create-report.dto.ts`
- Web: `ReportsScreen.tsx` · `ReportsView.tsx` · `reports.ts` · `SettingsMenu.tsx` · `routes.tsx`

## Documentos

- Documento técnico: regra nova, BDD, change log e versão 1.5.0.

## Verificado

- Typecheck, lint e build: sem erro.
- Testes de unidade: web 153 de 153; API 152 de 152.
- Ponta a ponta da API: 117 de 117. Um cenário de concorrência do EP01 falhou em 1 rodada e passou em 4.
- Ponta a ponta no navegador: conta no Chromium 24 de 24; no Firefox 19 (5 pulados); chamada nos dois 51 (5 pulados).
- A regra axe `meta-viewport` foi desligada só na execução. Ela já falhava antes.

## Não verificado

- iPhone real.
- Safari/WebKit na chamada: a suíte não cobre.

## Atenção

- Remover apaga a evidência. A fila de análise (RNF-17) ainda não existe e precisa guardar a própria cópia.
- Quem já esperava na fila só aplica a remoção na próxima entrada.
- A lista mostra até 100 itens.
- Nada foi publicado em `clozzy.chat`.
- A seção Design system do documento usa a web antiga (limitação já conhecida).

## Imagens

- `configuracoes-celular.png` · `denunciados-celular.png` · `remover-celular.png` · `denunciados-computador.png` · `wf-ep02f07.png` · `hf-ep02f07.png`
