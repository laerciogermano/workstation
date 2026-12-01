# Entrega — Ícone de conta em cima (versão 1.5.0)

## Feito

- O botão de conta fica no canto de cima, à direita, acima do quadro “você” (RN-16).
- Vale no celular e no navegador.
- O botão saiu da coluna de controles.
- O botão continua ativo com a caixa de permissão ou de localização aberta.

## Código

- `RandomCallScreen.tsx` · `RandomCallScreen.module.css` · `CallControls.tsx`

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

- Nada foi publicado em `clozzy.chat`.
- A seção Design system do documento usa a web antiga (limitação já conhecida).

## Imagens

- `chamada-celular.png` · `chamada-computador.png` · `wf-ep02f02.png` · `hf-ep02f02.png`
