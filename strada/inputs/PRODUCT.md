# Product

<!-- impeccable:product-schema 1 -->

Fontes: [kickoff de 2026-10-26](03.%20DESENVOLVIMENTO/inputs/2026-10-26-kickoff.md), [levantamento de 2026-09-21](03.%20DESENVOLVIMENTO/inputs/2026-09-21-reuniao-de-levantamento-tecnico.md) e [regras de conferência de 2026-09-24](03.%20DESENVOLVIMENTO/inputs/2026-09-24-email-escopo-digitalizacao.md). Ainda não há escopo formal; o que está marcado «Pendente» não deve ser presumido.

## Platform

web (tela de triagem para a equipe da central) e processamento de documentos em lote, sem interface, depois do scanner.

## Stack

Pendente (arquitetura). Restrição já combinada: código, dados e ambiente na **conta de nuvem da Strada** desde a semana 1, com plano de saída. Este repositório guarda só documentos e protótipos.

## Users

- **Conferentes da central de triagem de Rondonópolis** (cerca de 8 pessoas): digitalizam os lotes e decidem os campos divergentes na tela de triagem. Passam o dia nesta tela.
- **Supervisão da central:** acompanha a operação e o piloto.
- **Back-office da Strada (sistema):** recebe dado e imagem de cada contrato conferido.
- Fora do MVP: motoristas, postos credenciados e contratantes (portal).

## Product Purpose

Tirar a conferência manual de cerca de 20 mil documentos por dia e reduzir os cerca de 15 dias até o pagamento do posto. Sucesso, segundo a Strada: 1) velocidade; 2) confiabilidade da conferência. Reduzir equipe não é objetivo.

## Positioning

Concorre com fornecedores de digitalização por consumo. O diferencial é conectar as pontas (sistema de log, Strada Pay, back-office) e aplicar as regras de conferência da Strada, não só extrair texto.

## Operating Context

- Lote = capa (com o número do lote) e os documentos seguintes até a próxima capa: recibo de quitação, ticket de pesagem ou descarga, nota fiscal, CT-e, canhotos.
- Carga única ou fracionada; regras de peso diferentes para grãos e para fertilizantes, algodão, palete e óleo.
- O papel continua: vai para a caixa do contratante (guarda de cinco anos); o DocFlow indexa caixa e posição.
- Idioma: pt-BR.

## Capabilities and Constraints

- **O sistema nunca reprova sozinho:** aponta a divergência; uma pessoa da Strada decide. Tudo fica registrado.
- Documentação em cópia (xerox) é passível de ajuste: o sistema precisa distinguir original de cópia ou deixar isso à triagem (pendente).
- Captura pelo motorista ou pelo posto nunca é obrigatória.
- Sem segredos nem dados pessoais reais em nenhum artefato; usar dados fictícios.
- Coerência com o checklist de fornecedores da Strada (ISO/IEC 27001:2022, BCB, LGPD).

## Brand Commitments

Pendente (identidade visual da Strada não recebida). O deck de kickoff usou a identidade da Leany com o logotipo da Strada (`02. APRESENTAÇÕES/2026-10-26-kickoff/img/strada-cor.svg`).

## Evidence on Hand

- Exemplos reais de lotes e recibos em `00. BRIEFING/2026-09-24-email-escopo-digitalizacao/` (com dados pessoais: não reproduzir).
- **Ausências que não se podem inventar:** escopo formal, critérios de aceite, definição de «documento», layout da capa com código, campos do Strada Pay, modelo dos scanners, identidade visual da Strada.

## Product Principles

1. **A pessoa decide a exceção; o sistema faz o resto.**
2. **Velocidade antes de tudo**, sem perder a confiabilidade.
3. **Tudo rastreável:** quem conferiu o quê, quando, e onde está o papel.
4. **Só o MVP de Rondonópolis**; motorista e postos entram por decisão nas revisões de ciclo.

## Accessibility & Inclusion

Pendente (escopo). Referência padrão da Leany, se o escopo não disser outra coisa: WCAG 2.1 AA.
