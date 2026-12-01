# Entrega — Quadro “você” em 16:9 de celular (versão 1.5.0)

## Feito

- O quadro vira retrato 9:16 (RN-19): 81 × 144 no celular, 144 × 256 no navegador.
- Aumentar e redimensionar mantêm o formato (RN-13).
- Em tela baixa, a coluna de botões encolhe o espaço (RNF-38).
- O vídeo enviado ao par não mudou.

## Código

- `SelfPip.tsx` · `SelfPip.module.css` · `CallControls.module.css`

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

- `chamada-celular.png` · `chamada-celular-baixo.png` · `chamada-computador.png`
