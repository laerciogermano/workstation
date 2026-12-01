# Entrega — Aviso de rosto (versão 1.5.0)

## Feito

- Sem rosto, o vídeo próprio fica preto (já existia) e o aviso aparece no centro (RN-18, EP04 RF-07).
- Texto: “Coloque o rosto na câmera. Sem rosto, seu vídeo fica preto.”
- Vale na fila e com par. Some quando o rosto volta.
- Não aparece com a câmera desligada pela pessoa nem com uma caixa aberta.

## Código

- `VideoStage.tsx` · `VideoStage.module.css` · `useRandomCall.ts`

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
- O hi-fi não mostra o aviso: o EP04 não tem hi-fi.
- Safari/WebKit na chamada: a suíte não cobre.

## Atenção

- Nada foi publicado em `clozzy.chat`.
- A seção Design system do documento usa a web antiga (limitação já conhecida).

## Imagens

- `sem-rosto-celular.png` · `sem-rosto-computador.png` · `wf-ep04df02.png`
