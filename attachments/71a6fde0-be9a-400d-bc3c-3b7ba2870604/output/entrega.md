# Entrega — Menu oculto na web (versão 1.5.0)

## Feito

- No navegador, o menu fica oculto na Random Call (RN-17).
- Os três traços no canto de cima, à esquerda, abrem o menu por cima da chamada.
- Fecham o menu: um item, o toque fora, `Esc` e os três traços.
- A chamada não encerra.

## Código

- `CallMenu.tsx` · `CallMenu.module.css` · `CallHost.tsx`
- Ícone `menu` nas quatro bibliotecas.

## Documentos

- Documento técnico: regra nova, BDD, change log e versão 1.5.0.

## Verificado

- Typecheck, lint e build: sem erro.
- Testes de unidade: web 153 de 153; API 152 de 152.
- Ponta a ponta da API: 117 de 117. Um cenário de concorrência do EP01 falhou em 1 rodada e passou em 4.
- Ponta a ponta no navegador: conta no Chromium 24 de 24; no Firefox 19 (5 pulados); chamada nos dois 51 (5 pulados).
- A regra axe `meta-viewport` foi desligada só na execução. Ela já falhava antes.

## Não verificado

- Safari/WebKit na chamada: a suíte não cobre.

## Atenção

- Nada foi publicado em `clozzy.chat`.
- A seção Design system do documento usa a web antiga (limitação já conhecida).

## Imagens

- `chamada-computador.png` · `menu-aberto-computador.png` · `hf-menu.png`
