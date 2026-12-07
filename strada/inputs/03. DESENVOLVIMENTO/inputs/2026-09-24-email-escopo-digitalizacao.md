# E-mail «Escopo Digitalização — Strada Log» e regras de conferência do frete

E-mail de Gerson Teixeira (CTO da Strada) para Esdras Araujo e Bruno Gruner, em 2026-09-24, às 8h56, que formaliza a necessidade e envia as regras de conferência do documento de frete, com exemplos reais. É a fonte das regras de negócio da conferência: peso, produto, nota fiscal, CT-e, verificação cruzada da viagem e ajustes. O mesmo conteúdo está no PPTX «Pontos para Validação do Documento», anexo ao e-mail.

**Originais:** `00. BRIEFING/2026-09-24-email-escopo-digitalizacao/` (`email-gerson.pdf` e os 7 anexos).

## Necessidade

- Digitalizar o processo de **triagem de documentos** dentro da Strada.
- A validação envolve 4 documentos: **nota fiscal, CT-e, ticket de balança e capa**.
- Volume diário de **20 mil documentos**. Cada caixa guarda de 500 a 600 documentos.
- A digitalização é feita pelo **time interno da Strada, em Rondonópolis, com scanners da própria Strada**.

## Regras de conferência

### 1. Verificação de peso

O peso de chegada precisa bater com o peso líquido do ticket.

| Produto | Documento obrigatório | Peso para finalizar |
| --- | --- | --- |
| Grãos | Ticket de descarga, sempre. Sem ele, a finalização não pode ser feita | Peso líquido exato do ticket de descarga (não usar peso de origem nem estimativa) |
| Fertilizantes, algodão, palete, óleo | CT-e e canhoto assinado (nome completo, RG ou CPF do recebedor e data, ou carimbo do local de entrega) | Peso de origem (carregado), não o de descarga |

**Caso 1 — ticket com peso menor que o finalizado:** gera ajuste (desconto do valor da quantidade descarregada a menos). Antes, verificar se é **complemento de carga** (dois contratos para um único ticket de descarga); nesse caso o ajuste é analisado individualmente e muitas vezes não é cabível.

**Caso 2 — ticket com peso maior que o peso de origem:** não há ajuste. Paga-se só até o peso de origem, que é o teto; o excedente no destino pode vir de umidade ou outra variação e não é carga contratada.

### 2. Produto

O produto finalizado no recibo de quitação deve ser o mesmo do ticket de descarga ou do CT-e.

### 3. Nota fiscal

O número da nota fiscal no recibo de quitação deve ser igual ao do ticket de descarga ou dos canhotos assinados.

### 4. CT-e

O número do CT-e no recibo de quitação deve ser o mesmo enviado com a documentação de finalização (quando aplicável).

### 5. Quando algo não bate: a documentação é desta viagem?

Se algum dado dos pontos 2 a 4 divergir, conferir se coincidem entre o recibo de quitação e o ticket ou o CT-e: **placa do cavalo, nome do motorista e CPF do motorista**. Objetivo: saber se a documentação pertence àquela viagem ou se está trocada com a de outra.

### 6. Ajustes e penalizações ao finalizador

- **Grãos sem ticket:** ajuste no valor total do frete, por falta de comprovação da descarga.
- **Fertilizantes, algodão, paletes, óleo e demais produtos** sem ticket e sem canhotos assinados corretamente: ajuste no valor total do frete.
- **Cópias (xerox):** passível de ajuste; toda a documentação precisa ser original.

### Checklist rápido (resumo do PPTX)

- Peso finalizado confere com o ticket (grãos) ou com o peso de origem (demais produtos).
- Produto igual em recibo, ticket e CT-e.
- Número da nota fiscal idêntico em todos os documentos.
- Número do CT-e confere com a documentação de finalização.
- Placa, motorista e CPF batem com a viagem em caso de divergência.
- Documentação original, nunca cópia.

## Anexos

| Arquivo | O que é |
| --- | --- |
| `Pontos para Validação do Documento-1.pptx` | 8 slides com as regras acima |
| `LOTE 4143770.pdf` | Exemplo de lote completo digitalizado (capa e documentos), 2 páginas, sem camada de texto |
| `Image (28).png`, `Image (29).png`, `Image (30).png` | Recibos de quitação do Strada Pay com ticket, nota e CT-e, com os campos conferidos marcados em vermelho e amarelo |
| `Mídia (14).jpeg`, `Mídia (15).jpeg` | Fotografias de documentos e caixas |

**Atenção:** os anexos são documentos reais e contêm **dados pessoais** (nome e CPF de motoristas, placas, cartões mascarados). Não transcreva esses dados para nenhum arquivo deste repositório nem os use em protótipos, decks ou testes; use dados fictícios. O tratamento destes dados segue a política de dados da Strada (LGPD), ainda por receber.
