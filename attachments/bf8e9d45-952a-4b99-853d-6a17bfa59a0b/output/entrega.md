# Entrega — fundo preto da Random Call

## Resultado

- No tema Claro, a Random Call fica preta no celular e no navegador.
- O menu, o vídeo e a conversa ficam pretos.
- O logo, os ícones e os textos usam as cores do tema Escuro.
- As caixas de permissão, de localização e de denúncia seguem o tema escolhido.
- As Configurações seguem o tema escolhido.

## Causa

- O vídeo já era preto.
- No navegador, o menu e a conversa seguiam o tema.

## Correção

- `CallHost` fixa `data-tema="preto"`.
- `FollowTheme` devolve o tema escolhido às caixas.
- `Rail.module.css` e `Brand.module.css`: as regras do tema Claro não entram no trecho Escuro.

## Regra

- `RNF-30` agora inclui o menu, a conversa e as três caixas.

## Testes

- Tipos e lint: sem erro.
- Unitários: 135 de 135. Um teste falhou na primeira execução e passou nas 4 seguintes.
- Navegador, execução normal: 7 falhas. As 7 também ocorrem sem esta mudança.
- Navegador, com a regra `meta-viewport` desligada só no teste: 104 passam, 15 pulados, 1 falha.
- A falha restante (`f01`, duas abas no Firefox) também ocorre sem esta mudança.
- Teste novo: `RNF-30` em `e2e/ep-02-random-call.spec.ts`.

## Pendências fora deste card

- A barra do navegador no celular (`theme-color`) segue o tema.
- O protótipo hi-fi não foi alterado.
- `meta-viewport`: o bloqueio de zoom reprova o teste de acessibilidade.

## Anexos

- `codigo.patch`
- `computador-1-caixa.png` · `computador-2-chamada.png` · `computador-3-denuncia.png`
- `celular-1-caixa.png` · `celular-2-chamada.png` · `celular-3-denuncia.png`
- `ep02-nao-negociais.html` · `conteudo.html` · `clozzy-documento-tecnico.html`
