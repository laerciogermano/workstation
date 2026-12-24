# Diagrama de classes — tabelas da API

Mapa das rotas e da base por trás de cada uma: [`relatorio-apis-bases.md`](relatorio-apis-bases.md).

Dados no Postgres usados por `connect-max-api`. Três schemas:

- `portal_franqueado` — réplica do portal (funil + JSON em `recurso`)
- `fornetech` — dados próprios (vendas, custos, estoque, banco, contas)
- `pos_venda` — marcações do Ped. Checklist

Linha cheia = FK no banco. Linha pontilhada = mesmo id, sem FK.

DDL: [`../sql/schema-normalizado.sql`](../sql/schema-normalizado.sql), [`../sql/schema-recurso.sql`](../sql/schema-recurso.sql). Tabelas `fornetech` e `pos_venda` nascem no primeiro uso (`src/*.js`).

## Funil (`portal_franqueado`)

```mermaid
classDiagram
  direction TB

  class franquia {
    +int id PK
    +text razao_social
    +text cnpj
    +text nome
    +timestamptz synced_at
  }
  class vendedor {
    +bigint id PK
    +int franquia_id FK
    +int portal_id
    +text nome
  }
  class cliente {
    +bigint id PK
    +int franquia_id FK
    +text cnpj
    +text nome
    +text email
    +text telefone
    +text whatsapp
  }
  class orcamento {
    +bigint id PK
    +int franquia_id PK
    +bigint vendedor_id FK
    +bigint cliente_id FK
    +int numero
    +text data
    +text status
    +text cliente_nome
    +text vendedor_nome
    +float total
    +text total_texto
    +timestamptz synced_at
  }
  class pedido {
    +bigint id PK
    +int franquia_id FK
    +bigint orcamento_id FK
    +bigint vendedor_id FK
    +bigint cliente_id FK
    +int numero
    +text data
    +text status
    +text cliente_nome
    +text vendedor_nome
    +text cnpj
    +text email
    +text telefone
    +text whatsapp
    +float total
    +text total_texto
    +timestamptz synced_at
  }
  class pedido_item {
    +bigint pedido_id PK_FK
    +int seq PK
    +int franquia_id FK
    +int id_produto
    +text produto
    +text ncm
    +float quantidade
    +float valor_unitario
    +float lucro_percentual
    +float valor_extra
    +float total
    +float total_unidade
  }
  class nota_fiscal {
    +bigint id PK
    +int franquia_id FK
    +bigint cliente_id FK
    +int numero
    +text status
    +text tipo
    +text cliente_nome
    +text data
    +text transportadora
    +float total
    +text total_texto
    +text pdf
    +text xml_url
    +timestamptz synced_at
  }
  class nota_fiscal_xml {
    +bigint nota_id PK_FK
    +text xml
    +timestamptz synced_at
  }
  class conta_receber {
    +bigint id PK
    +int franquia_id FK
    +bigint nota_id FK
    +bigint pedido_id FK
    +bigint cliente_id FK
    +text status
    +text vencimento
    +text titulo
    +int fatura_n
    +int nf_numero
    +text cliente_nome
    +text cnpj
    +text descricao
    +float valor
    +text valor_texto
    +text email
    +text telefone
    +text whatsapp
    +timestamptz synced_at
  }
  class faturamento_linha {
    +bigint id PK
    +int franquia_id FK
    +text vendedor_nome
    +text nota
    +text pedido
    +text data
    +float total
  }
  class chamado {
    +bigint id PK
    +int franquia_id FK
    +text status
    +text assunto
    +text envolvidos
    +text criado_em
    +text editado_por
    +text ultima_interacao
    +jsonb payload
    +timestamptz synced_at
  }
  class notificacao {
    +bigint id PK
    +int franquia_id FK
    +text assunto
    +text enviado_por
    +text data
    +jsonb payload
    +timestamptz synced_at
  }
  class recurso {
    +int franquia_id PK_FK
    +text tipo PK
    +text chave PK
    +int pagina
    +int ord
    +jsonb payload
    +timestamptz synced_at
  }

  franquia "1" --> "*" vendedor : tem
  franquia "1" --> "*" cliente : tem
  franquia "1" --> "*" orcamento : tem
  franquia "1" --> "*" pedido : tem
  franquia "1" --> "*" pedido_item : tem
  franquia "1" --> "*" nota_fiscal : tem
  franquia "1" --> "*" conta_receber : tem
  franquia "1" --> "*" faturamento_linha : tem
  franquia "1" --> "*" chamado : tem
  franquia "1" --> "*" notificacao : tem
  franquia "1" --> "*" recurso : tem

  vendedor "1" --> "*" orcamento : vende
  vendedor "1" --> "*" pedido : vende
  cliente "1" --> "*" orcamento : compra
  cliente "1" --> "*" pedido : compra
  cliente "1" --> "*" nota_fiscal : recebe
  cliente "1" --> "*" conta_receber : deve

  orcamento "1" --> "*" pedido : vira
  pedido "1" --> "*" pedido_item : contem
  pedido "1" --> "*" conta_receber : gera
  nota_fiscal "1" --> "0..1" nota_fiscal_xml : xml
  nota_fiscal "1" --> "*" conta_receber : fatura
```

`GET /db/pedidos` lê `pedido` (join `orcamento`). Itens: `recurso` (`tipo=pedido_detalhe`) ou `pedido_item`.

`recurso.tipo` → chave: `cliente`, `cliente_detalhe`, `cliente_historico`, `orcamento_detalhe`, `orcamento_historico`, `pedido_detalhe`, `logistica`, `logistica_detalhe`, `transportadora`, `transportadora_detalhe`, `produto`, `nota_detalhe`, `fatura_detalhe`, `boleto`, `faturamento_vendedor`, `fluxo`.

## Dados próprios (`fornetech` + `pos_venda`)

```mermaid
classDiagram
  direction TB

  class pedido {
    +bigint id PK
  }
  class vendedor {
    +text nome
  }

  class venda {
    +bigint id PK
    +bigint pedido UK
    +date data_pedido
    +text cliente
    +text vendedor
    +text oc
    +text nf
    +text empresa
    +text produto
    +jsonb itens
    +numeric preco_custo
    +numeric valor_produtos
    +numeric frete
    +numeric motoboy
    +numeric correios
    +numeric transportadora
    +numeric brinde
    +numeric valor_nf
    +numeric margem_pct
    +timestamptz criado_em
    +timestamptz atualizado_em
  }
  class pedido_custo {
    +bigint pedido PK
    +text vendedor_comissao
    +date data_pedido
    +text cliente
    +text oc
    +text nf
    +text produto
    +numeric preco_custo
    +numeric preco_venda
    +numeric frete_compra
    +numeric frete_envio
    +numeric brinde
    +numeric valor_nf
    +numeric margem_pct
    +numeric comissao_pct
    +numeric comissao
    +text comissao_status
    +numeric royalties
    +text fonte
    +timestamptz atualizado_em
  }
  class estoque_item {
    +bigint id PK
    +text produto UK
    +numeric quantidade
    +numeric custo_unitario
    +numeric margem
    +date data_entrada
    +date data_ultima_saida
    +text observacoes
    +text link_anuncio
    +bool ativo
    +timestamptz criado_em
    +timestamptz atualizado_em
  }
  class estoque_movimento {
    +bigint id PK
    +bigint item_id FK
    +text tipo
    +numeric quantidade
    +numeric saldo_depois
    +numeric custo_unitario
    +text motivo
    +bigint pedido_id
    +timestamptz criado_em
  }
  class categoria_transacao {
    +bigint id PK
    +text nome UK
    +text grupo
    +text custo
    +bool no_resultado
    +bool vinculavel_pedido
  }
  class regra_categoria {
    +bigint id PK
    +text padrao
    +text sentido
    +bigint categoria_id FK
    +int prioridade
  }
  class transacao_bancaria {
    +bigint id PK
    +text conta
    +date data
    +text descricao
    +text contraparte
    +numeric valor
    +numeric saldo
    +text hash UK
    +bigint categoria_id FK
    +text categoria_origem
    +text observacao
    +timestamptz criado_em
  }
  class transacao_pedido {
    +bigint transacao_id PK_FK
    +bigint pedido_id PK
    +numeric valor
  }
  class perfil {
    +bigint id PK
    +text nome UK
    +text descricao
    +text escopo
    +text[] permissoes
    +bool sistema
    +timestamptz criado_em
  }
  class usuario {
    +bigint id PK
    +text nome
    +text email UK
    +text senha_hash
    +bigint perfil_id FK
    +text vendedor_nome
    +bool ativo
    +timestamptz ultimo_login
    +timestamptz criado_em
  }
  class checklist {
    +bigint pedido_id PK
    +int franquia_id
    +jsonb portal
    +jsonb itens
    +timestamptz itens_em
    +jsonb marcas
    +int versao
    +timestamptz criado_em
    +timestamptz atualizado_em
  }

  estoque_item "1" --> "*" estoque_movimento : movimenta
  categoria_transacao "1" --> "*" regra_categoria : classifica
  categoria_transacao "1" --> "*" transacao_bancaria : categoriza
  transacao_bancaria "1" --> "*" transacao_pedido : parte
  perfil "1" --> "*" usuario : autoriza

  pedido "1" .. "0..1" venda : planilha
  pedido "1" .. "0..1" pedido_custo : custos
  pedido "1" .. "*" transacao_pedido : extrato
  pedido "1" .. "*" estoque_movimento : pedido_id
  pedido "1" .. "0..1" checklist : marcas
  vendedor "1" .. "*" usuario : vendedor_nome
```

## Rotas → tabela

| Rota | Tabela |
|---|---|
| `GET /db/pedidos` | `portal_franqueado.pedido` + `custos` + `valorFrete` de `recurso` (`logistica_detalhe`) |
| `GET /db/pedidos/:id` | `recurso` (`pedido_detalhe`) + `valorFrete` |
| `GET /db/orcamentos` | `orcamento` |
| `GET /db/notas-fiscais` | `nota_fiscal` (+ `nota_fiscal_xml`) |
| `GET /db/notas-fiscais/:id/xml` | `nota_fiscal_xml` (passo `nota_xml` do `sync-faltantes`) |
| `GET /db/faturas` | `conta_receber` |
| `GET /db/faturamento` | `faturamento_linha` |
| `GET /db/chamados` `/db/notificacoes` | `chamado` / `notificacao` |
| `GET /db/clientes` `/logistica` `/produtos` `/boletos` `/transportadoras` | `recurso` |
| `GET /vendas` | `fornetech.venda` + `valorFrete` de `recurso` (`logistica_detalhe`) |
| `GET /pedidos/:id/custos` | `fornetech.pedido_custo` + `valorFrete` |
| `GET /estoque` | `estoque_item` + `estoque_movimento` |
| `GET /transacoes` | `transacao_bancaria` + `transacao_pedido` + `categoria_transacao` |
| `POST /auth/login` `/admin/*` | `usuario` + `perfil` |
| `GET /pos-venda/checklist` | `pos_venda.checklist` |

`GET /pedidos` (sem `/db`) lê o HTML do portal, não o Postgres. Custos anexados vêm de `pedido_custo`. `valorFrete` vem de `recurso` (`logistica_detalhe`), cruzado pelo nº do pedido.

## Caminho inverso

Apagar este arquivo e o link em [`../README.md`](../README.md). O mapa das rotas fica em [`relatorio-apis-bases.md`](relatorio-apis-bases.md). O diagrama antigo só do funil continua em [`../../portal-api/SCHEMA-REPLICA.md`](../../portal-api/SCHEMA-REPLICA.md).

**Antes (frete):** `GET /vendas` e `/pedidos` não cruzavam `logistica_detalhe`. **Rollback:** tirar `valorFrete` das linhas acima.

**Antes (XML):** o sync não preenchia `nota_fiscal_xml`. **Rollback:** `DELETE FROM portal_franqueado.nota_fiscal_xml`.
