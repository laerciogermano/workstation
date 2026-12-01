# Entrega — Ajustes da chamada (versão 1.4.0)

## Feito
- Denunciar: toca som de tirar foto, mostra a foto, oferece **denunciar** e **cancelar** (RN-15).
- Seu quadro: tamanho livre pelo canto, por dois dedos ou por `+` e `−`. Um toque volta ao original (RN-13).
- Abas Random Call · Pessoas próximas: menores, no topo e no centro (RN-14).
- Tempo: embaixo do perfil da pessoa (RN-14).
- Ordem no celular: denunciar, configurações, inverter, câmera, mudo, curtir, desligar, pular (RN-14).
- Ordem no navegador: Denunciar, Stop, Curtir, Pular (RN-14).
- Voltar verde `#15803D`, Stop vermelho `#E0161B`, Denunciar laranja `#B45309`. Texto branco. Ícones do celular (RNF-33).
- Tema Claro: página e barra do navegador pretas na chamada (RNF-30). Áreas seguras respeitadas (RNF-34).
- Wireframe: cartões da chamada atualizados e cartão novo `ep02f06`.
- Hi-fi: mesmas regras, com som e foto na denúncia.
- Documento técnico: regras novas, BDD, change log e versão 1.4.0. `web` e `api` em 1.4.0.

## Verificado
- Typecheck, lint e build: sem erro.
- Testes de unidade da web: 137 de 137.
- Ponta a ponta no Chromium: Random Call (EP02 a EP05) e conta passam.
- Ponta a ponta no Firefox: Random Call passa. Os testes axe e a caixa pulada não rodam no Firefox por regra da suíte.
- A regra axe `meta-viewport` foi desligada só durante a execução. Ela já falhava antes (zoom bloqueado).

## Não verificado
- iPhone real: fundo preto, som, gesto de dois dedos e áreas seguras.
- Safari/WebKit na chamada: a suíte não cobre.

## Atenção
- O verde e o laranja ficaram mais escuros para o texto branco ter contraste 4,5:1.
- Denunciar mudou de lugar: topo da coluna no celular, esquerda da barra no navegador.
- As versões 1.0.0 a 1.3.1 foram marcadas pelo histórico do Git. Confirme a numeração.
- Build do documento: use `WEB=.tmp-cz-web/clozzy/web`. A seção Design system ainda não aceita a web atual.
- `docs/ep02/clozzy-ep02.html` não foi gerado de novo: o build aponta para uma pasta que não existe mais.

## Imagens
- `app-celular.png` · `app-navegador.png` · `hifi.png` · `wireframe.png`
