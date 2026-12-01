# Entrega — Pessoas próximas no iPhone (versão 1.5.0)

## Feito

- A caixa no iPhone e no iPad mostra três passos dos Ajustes (EP03 RN-10).
- Antes, ela mandava usar o ícone ao lado do endereço. Esse ícone não existe no iPhone.
- O botão vira **Recarregar**: a página volta no modo Pessoas próximas e pede a localização de novo.

## Análise

- O erro mostrado é a recusa do próprio iOS (código 1 de `getCurrentPosition`).
- O cabeçalho de produção está correto: `geolocation=(self)` em `clozzy.chat`.
- Causa provável 1: Serviços de Localização desligado para o navegador nos Ajustes.
- Causa provável 2: o Safari mantém a recusa até recarregar a página.
- A causa não foi reproduzida em iPhone real.

## Código

- `LocationCard.tsx` · `callMode.ts` · `device.ts`

## Documentos

- Documento técnico: regra nova, BDD, change log e versão 1.5.0.

## Verificado

- Typecheck, lint e build: sem erro.
- Testes de unidade: web 153 de 153; API 152 de 152.
- Ponta a ponta da API: 117 de 117. Um cenário de concorrência do EP01 falhou em 1 rodada e passou em 4.
- Ponta a ponta no navegador: conta no Chromium 24 de 24; no Firefox 19 (5 pulados); chamada nos dois 51 (5 pulados).
- A regra axe `meta-viewport` foi desligada só na execução. Ela já falhava antes.

## Não verificado

- iPhone real. Confirme no aparelho antes de fechar o card.
- Safari/WebKit na chamada: a suíte não cobre.

## Atenção

- Nada foi publicado em `clozzy.chat`.
- A seção Design system do documento usa a web antiga (limitação já conhecida).

## Imagens

- `localizacao-iphone.png`
