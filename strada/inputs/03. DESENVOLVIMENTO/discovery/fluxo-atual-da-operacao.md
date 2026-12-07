---
title: Fluxo atual da operação
status: rascunho
---

# Fluxo atual da operação

Como a documentação de frete é tratada hoje na central de triagem de Rondonópolis, em três fases: recebimento, conferência e envio. Cada passo indica quem faz, o que entra, o que é feito e o que sai.

## Fluxo em imagem

![Fluxo atual em três fases, com personas e objetos](images/fluxo-atual-ilustrado.svg)

## Personas

| Persona | Quem é | O que faz no processo |
| --- | --- | --- |
| Embarcador (contratante) | Dono da carga, como ADM, Amaggi, LDC e Cargill | Contrata o frete e recebe a documentação conferida |
| Transportador | Dono dos caminhões | Adianta o frete ao motorista. Pode ser finalizador e destino de documentos |
| Motorista | Quem leva a carga | Carrega, descarrega e entrega os papéis ao finalizador |
| Finalizador | Posto credenciado ou transportador | Finaliza a viagem no sistema, monta o lote e envia à Strada |
| Correio ou entregador | Correio, transportadora de encomendas ou o próprio cliente | Leva o lote até a central |
| Recebedor | Pessoa da central | Abre os envelopes e registra os lotes |
| Conferente | Equipe da central | Confere, ajusta e penaliza |
| Expedidor | Pessoa da central | Registra a caixa, monta as listas e despacha |
| Guarda de arquivo | Empresa que armazena o papel | Recebe as caixas |

## Objetos

| Objeto | Descrição |
| --- | --- |
| Contrato | Registro de uma viagem no sistema. É a unidade que se confere |
| Capa de lote | Folha com número do lote, CNPJ e nome do finalizador, data de corte e lista de contratos |
| Recibo de quitação | Comprovante padrão da finalização, impresso do sistema. É a referência da conferência |
| Ticket de descarga | Pesagem no local de entrega, com peso líquido. Não tem padrão |
| Nota fiscal (NF) | Nota da mercadoria, de venda ou de remessa |
| CT-e | Conhecimento de Transporte Eletrônico, com locais de saída e de chegada |
| Canhoto assinado | Comprovante de entrega da NF ou do CT-e, com nome, RG ou CPF e data, ou carimbo |
| Carta de correção | Carta ou e-mail que justifica uma mudança, como troca de motorista |
| Lote | Capa de lote e a documentação dos contratos listados nela |
| Envelope (malote) ou caixa | Embalagem em que os lotes chegam |
| Pilha do dia | Lotes recebidos no mesmo dia, aguardando conferência |
| Planilha de localização | Planilha na nuvem com contrato, caixa, prateleira e código |
| Caixa de arquivo | Caixa identificada, de um contratante, com o papel conferido |
| Arquivo .txt | Lista de contratos de uma caixa, enviada à empresa de guarda |
| Planilha da ADM | Lista de contratos de uma caixa, no formato da ADM |
| Protocolo | Lista dos documentos enviados a um transportador |

## Antes da central

Contexto: acontece fora da Strada e produz o lote que entra na fase 1.

### A. Viagem e entrega

- **Quem:** embarcador, transportador e motorista.
- **Entrada:** carga e contrato de frete.
- **O que faz:** o motorista recebe o adiantamento (60 a 70%), carrega, transporta e descarrega.
- **Saída:** NF, CT-e, ticket de descarga ou canhotos assinados.

### B. Finalização

- **Quem:** finalizador.
- **Entrada:** papéis da viagem.
- **O que faz:** finaliza a viagem no sistema com o peso de chegada e paga o saldo. Se a quebra de peso for muito grande, o sistema bloqueia aquele valor; a diferença é corrigida depois, na conferência.
- **Saída:** recibo de quitação.

### C. Montagem e envio do lote

- **Quem:** finalizador.
- **Entrada:** recibos e comprovantes do período.
- **O que faz:** grampeia a documentação de cada contrato, imprime a capa de lote e envia em até 15 dias do faturamento.
- **Saída:** envelope ou caixa com o lote.

## Fase 1: Recebimento

Começa na chegada do envelope e termina quando o lote fica «Recebido» e vai para a pilha.

```mermaid
flowchart TD
    A(["Envelope chega"]) --> B["Passo 1: Abrir e verificar"]
    B --> C{"Tem capa de lote<br/>e recibo de quitação?"}
    C -- não --> X["Exceção: devolver ao remetente"]
    C -- sim --> D["Passo 2: Registrar o recebimento"]
    D --> E["Passo 3: Empilhar por data"]
    E --> F(["Fase 2"])
```

### 1. Abrir e verificar

- **Quem:** recebedor.
- **Entrada:** envelope ou caixa.
- **O que faz:** abre, verifica se há capa de lote e recibo de quitação e separa os lotes de posto dos lotes de transportador.
- **Saída:** lotes separados por tipo de finalizador.

### 2. Registrar o recebimento

- **Quem:** recebedor.
- **Entrada:** capa de lote.
- **O que faz:** abre a tela de rede credenciada (posto) ou de contratado (transportador), digita o CNPJ e a data de corte, localiza o lote e clica em Receber.
- **Saída:** lote «Recebido», com data e usuário. Todos os contratos da capa contam como recebidos.

### 3. Empilhar por data

- **Quem:** recebedor.
- **Entrada:** lote recebido.
- **O que faz:** coloca o lote na pilha identificada com a data do recebimento.
- **Saída:** pilha do dia.

### Exceções do recebimento

| Exceção | O que se faz | Saída |
| --- | --- | --- |
| Falta capa de lote ou recibo de quitação | Volta ao envelope com recado do que falta. O correio recolhe no dia seguinte. Nada é registrado no sistema | Envelope devolvido ao remetente |
| Lote veio incompleto | Não é percebido nesta fase: o lote inteiro é recebido | Tratado na conferência |

## Fase 2: Conferência

Começa na pilha mais antiga e termina no check do contrato no sistema.

```mermaid
flowchart TD
    A(["Pilha mais antiga"]) --> B["Passo 4: Abrir o lote"]
    B --> C{"O papel do<br/>contrato veio?"}
    C -- não --> X1["Exceção: contrato pendente"]
    C -- sim --> D["Passo 5: Conferir o papel"]
    D --> E{"Resultado"}
    E -- "sem comprovação ou<br/>não é da viagem" --> X2["Exceção: penalizar"]
    E -- "peso a menor" --> X3["Exceção: ajustar o peso"]
    E -- "tudo confere" --> F["Passo 6: Dar o check"]
    X3 --> F
    F --> G{"Há mais contratos<br/>no lote?"}
    X1 --> G
    X2 --> G
    G -- sim --> C
    G -- não --> H(["Fase 3"])
```

### 4. Abrir o lote

- **Quem:** conferente.
- **Entrada:** lote da pilha mais antiga.
- **O que faz:** digita o lote no sistema e abre a lista de contratos.
- **Saída:** lista de contratos do lote na tela.

### 5. Conferir o papel

- **Quem:** conferente.
- **Entrada:** recibo de quitação, ticket de descarga, NF, CT-e, canhotos e carta de correção, quando houver.
- **O que faz:** compara os papéis de cada contrato com o recibo, em três verificações:
- **Comprovação:** grãos exigem ticket de descarga; fertilizantes, algodão, palete e óleo exigem CT-e e canhoto assinado. A documentação deve ser original.
- **Viagem:** confere placa, motorista, CPF, produto, NF, CT-e, peso de origem e local de descarga. A NF sozinha não decide; vale o conjunto. Se o ticket não bastar, consulta o CT-e e os canhotos.
- **Peso:** conforme as regras abaixo.
- **Saída:** contrato aprovado, com ajuste de peso ou com divergência.

| Peso | Regra |
| --- | --- |
| Grãos | Vale o peso líquido do ticket de descarga |
| Fertilizantes, algodão, palete e óleo | Vale o peso de origem |
| Chegou menos | Desconta a diferença, salvo complemento de carga ou tolerância do contrato |
| Chegou mais | Não há ajuste. O sistema limita o pagamento ao peso de origem |

Para reconhecer um ticket: se tem peso líquido, NF e placa, provavelmente é um ticket. O endereço no CT-e mostra se é de carregamento ou de descarga.

### 6. Dar o check

- **Quem:** conferente.
- **Entrada:** contrato conferido.
- **O que faz:** marca o contrato no sistema (de X vermelho para verde).
- **Saída:** contrato conferido, com o nome de quem conferiu. O lote fica «Processando» e passa a «Conferido» quando todos os contratos têm check.

### Exceções da conferência

| Exceção | O que se faz | Saída |
| --- | --- | --- |
| Peso a menor | Na tela de ajuste, informa o peso do ticket, lança o valor calculado e escreve a observação | Desconto na fatura do finalizador |
| Papel do contrato não veio | O contrato fica sem check. Cobra-se o restante do finalizador, com o código de rastreio | Lote parado em «Processando» |
| Passaram 15 dias sem o documento | Penaliza manualmente o finalizador por não entrega | Valor da viagem bloqueado |
| Placa ou motorista diferente, com carta de correção ou e-mail do contratante | Aceita a justificativa e segue a conferência | Contrato aprovado |
| Placa ou motorista diferente, sem justificativa | Penaliza e registra a observação de divergência | Valor da viagem bloqueado |
| Sem comprovação válida | Penaliza por não comprovar a descarga | Valor total do frete descontado |
| Cópia (xerox) no lugar do original | Passível de ajuste | Desconto, conforme o caso |
| Ticket é de outra viagem ou de carregamento | Não vale como comprovação | Penalização |
| Carga redirecionada | Vem um novo contrato e recibo junto da documentação anterior. Pesquisa-se onde houve a descarga | Contrato validado ou travado |
| Finalizador regulariza uma penalização | Entrega o original, a carta de correção ou o e-mail do contratante | Valor reembolsado |

## Fase 3: Envio

Começa ao registrar a localização e colocar o papel na caixa; termina na coleta ou entrega.

```mermaid
flowchart TD
    A(["Contratos conferidos"]) --> B["Passo 7: Registrar e guardar"]
    B --> C["Passo 8: Preparar a lista de envio"]
    C --> D{"Destino"}
    D -- "Amaggi, LDC, Cargill" --> E["Arquivo .txt"]
    D -- "ADM" --> F["Planilha por caixa"]
    D -- "Transportador" --> G["Protocolo"]
    E --> H["Passo 9: Despachar"]
    F --> H
    G --> H
    H --> I(["Fim da responsabilidade da Strada"])
    I -.-> X["Exceção: caixas devolvidas"]
    X -.-> C
```

### 7. Registrar e guardar

- **Quem:** expedidor.
- **Entrada:** contratos conferidos e seus papéis.
- **O que faz:** copia os dados da tela para a planilha de localização, anota o número da caixa e guarda o papel separado por contratante.
- **Saída:** planilha atualizada e caixa de arquivo.

### 8. Preparar a lista de envio

- **Quem:** expedidor.
- **Entrada:** caixa cheia ou documentos de um transportador.
- **O que faz:** monta a lista no formato do destino.

| Destino | Como se monta | Saída |
| --- | --- | --- |
| Amaggi, LDC e Cargill | Filtra a planilha pela caixa, copia os contratos para a planilha programada do cliente, passa para o bloco de notas, tira os espaços, salva com o prefixo do cliente e o código da caixa e sobe no site da empresa de guarda | Arquivo .txt enviado |
| ADM (São Paulo) | Cola os contratos da caixa na planilha, que completa os dados, informa o número da caixa e envia as planilhas compactadas por e-mail | Uma planilha por caixa |
| Transportadores | Digita contrato por contrato na planilha, que puxa CT-e, valor e empresa; preenche a data, imprime, salva em PDF, manda ao cliente e guarda cópia | Protocolo |

### 9. Despachar

- **Quem:** expedidor.
- **Entrada:** caixa com a lista enviada, ou documentos com o protocolo.
- **O que faz:** solicita a coleta das caixas; para transportadores, envia por correio ou entrega em mãos.
- **Saída:** documentação fora da central.

### Exceções do envio

| Exceção | O que se faz | Saída |
| --- | --- | --- |
| Lista não bate com o papel da caixa | O cliente devolve as caixas. A equipe redigita contrato por contrato e corrige | Caixas reenviadas |

## Fluxo de apoio: pedido de documento

Acontece a qualquer momento, quando o cliente pede um contrato.

- **Quem:** conferente.
- **Entrada:** número do contrato pedido.
- **O que faz:** consulta o status no sistema e localiza o papel conforme a tabela.
- **Saída:** localização informada ou documento escaneado enviado por e-mail.

| Situação | Onde está e o que se faz |
| --- | --- |
| «Pendente» ou «Enviado» | Não chegou. Pede o código de rastreio ao finalizador |
| «Recebido», sem check | Procura na pilha da data, ou confirma que não veio no lote |
| Com check, caixa na central | Acha a caixa pela planilha, procura o papel, escaneia e envia |
| Com check, caixa já enviada | Informa a caixa na guarda de arquivo |
| Enviado a transportador | Informa o protocolo |
