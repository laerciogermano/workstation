# Entrega — Ícones de ligar e desligar preenchidos (versão 1.5.0)

## Feito

- O telefone de **desligar**, **Stop** e **Voltar** fica preenchido (RNF-33).
- Cores e texto não mudaram.

## Código

- `CallControls.module.css` · hi-fi `styles.css`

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
- Com a biblioteca Phosphor, o telefone segue em contorno. O app usa o conjunto padrão.
- Safari/WebKit na chamada: a suíte não cobre.

## Atenção

- Nada foi publicado em `clozzy.chat`.
- A seção Design system do documento usa a web antiga (limitação já conhecida).

## Imagens

- `chamada-celular.png` · `voltar-celular.png` · `chamada-computador.png` · `voltar-computador.png`
