# Tela Lançar Ajustes

Captura da tela **Lançar Ajustes** do sistema da operação, em 2026-12-15. A imagem não identifica o nome do sistema. O que está abaixo é só o que aparece na captura; o efeito de cada tipo no pagamento não foi confirmado nesta tela.

![Tela Lançar Ajustes com o combo Tipo aberto](images/2026-12-15-lancar-ajustes.png)

## Composição visível acima do formulário

Linhas de desconto e o saldo, cortadas no topo da captura:

| Sinal | Linha |
| --- | --- |
| (−) | IRRF |
| (−) | SEST |
| (−) | Quebra |
| (−) | Perda (excedente a 0,00%) |
| (−) | Seguro |
| (−) | DESCONTO SALDO |
| (=) | Saldo de frete a pagar |

## Formulário

Faixa: «Todos os campos com * devem ser preenchidos.»

| Campo | O que a captura mostra |
| --- | --- |
| Tipo | Obrigatório. Combo aberto em «Selecionar» |
| Valor R$ | Obrigatório. Vazio na captura |
| Observação | Sem asterisco visível |

Botões: **Voltar**, **Inserir**, **Alterar**, **Limpar**. Abaixo, o título **Listagem dos Ajustes** (a lista em si não entra na captura).

## Tipos do combo

1. DESCONTO CONCEDIDO
2. DESCONTO RECEBIDO
3. DIFERENÇA PESO A MAIOR - ACRESCENTA
4. DIFERENÇA PESO A MENOR - DESCONTA
5. DOCUMENTO NÃO RECEBIDO
6. SALDO - FALTA ITEM CHECKLIST

## A confirmar

O [fluxo atual](../discovery/fluxo-atual-da-operacao.md#exceções-da-conferência) diz que peso a maior não gera ajuste (o pagamento fica no peso de origem) e que, no peso a menor, a pessoa informa o peso do ticket na tela de ajuste. Nesta captura o combo tem **DIFERENÇA PESO A MAIOR - ACRESCENTA** e o formulário pede **Valor R$**, sem campo de peso visível. Falta a Strada dizer quando cada tipo se usa e se o peso entra noutra tela.
