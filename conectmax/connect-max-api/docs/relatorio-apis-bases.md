# Relatório — APIs e bases por trás

Connect Max API (`connect-max-api`). Produção: `https://connect-max-api.laerciogermano.com`.  
Postgres: `connectmax` (Contabo). Isolamento: franquia **9** (Campinas).  
Este relatório **não grava** nada. Dados já existentes em pedidos, custos e vendas permanecem.

Diagrama só das tabelas: [`diagrama-classes.md`](diagrama-classes.md).  
Contrato HTTP: [`../openapi.yaml`](../openapi.yaml). Mapa do portal: [`../GETS.md`](../GETS.md).

## Bases

| Base | Onde | Quem escreve | Quem lê |
|---|---|---|---|
| Portal franqueado | `https://franqueado.conectmax.com/` (HTML + sessão) | `PATCH /pedidos/:id` (salvar com `enviar=0`) | rotas sem `/db` |
| Postgres `portal_franqueado` | réplica normalizada + JSON em `recurso` | sync (`scripts/sync-loop.mjs`, `portal-api/scripts/sync-campinas-postgres.mjs`) | `GET /db/*`, `valorFrete`, health do dashboard |
| Postgres `fornetech` | dados próprios | `/vendas`, `/estoque`, `/transacoes`, `/pedidos/:id/custos`, `/auth`, `/admin`, `/campanhas` | as mesmas rotas + `custos`/`venda` anexados em pedidos |
| Postgres `email_marketing` | campanhas antigas (marketing.conectmax.email) | sistema antigo | `scripts/migrar-campanhas-email.mjs` copia para `fornetech.campanha*` |
| Postgres `pos_venda` | marcações do Ped. Checklist | `PATCH /pos-venda/checklist/:pedidoId` | `GET /pos-venda/checklist*` e status de `/logistica` |
| Arquivo `checklist.json` | `/var/lib/connect-max-api/` (prod) | `PATCH /checklist/:pedidoId` | `GET /checklist` |
| Cache em memória | processo da API | contato de pedido (TTL 30 min) | `GET /faturas?contato=1`, `GET /pedidos/:id` |
| Arquivos estáticos | disco da API | deploy; `PUT /processos` grava `processos.html` | `/docs`, `/dashboard`, `/financeiro`, `/processos`, HTML de `/pedidos`, OpenAPI |

Linha cheia no diagrama = FK. Linha pontilhada = mesmo id de pedido, sem FK.

## Diagrama de classes — pedido no centro

```mermaid
classDiagram
  direction TB

  class PedidoAPI {
    +GET /pedidos
    +GET /pedidos/:id
    +PATCH /pedidos/:id
    +GET /db/pedidos
    +GET /db/pedidos/:id
    +GET /pedidos/:id/custos
    +PUT /pedidos/:id/custos
  }

  class PortalFranqueado {
    +page pedidos
    +page pedidos_edicao
    +ajax produtos.php
    +ajax salvar.php
  }

  class pedido {
    +bigint id PK
    +int franquia_id FK
    +bigint orcamento_id FK
    +int numero
    +text status
    +text cliente_nome
    +text vendedor_nome
    +float total
  }
  class pedido_item {
    +bigint pedido_id PK_FK
    +int seq PK
    +text produto
    +float quantidade
    +float total
  }
  class recurso {
    +int franquia_id PK
    +text tipo PK
    +text chave PK
    +jsonb payload
  }
  class venda {
    +bigint pedido UK
    +numeric preco_custo
    +numeric valor_nf
    +numeric margem_pct
  }
  class pedido_custo {
    +bigint pedido PK
    +numeric preco_custo
    +numeric comissao
    +numeric royalties
    +text fonte
  }
  class transacao_pedido {
    +bigint transacao_id PK
    +bigint pedido_id PK
    +numeric valor
  }
  class estoque_movimento {
    +bigint id PK
    +bigint pedido_id
  }
  class checklist_pos_venda {
    +bigint pedido_id PK
    +jsonb marcas
  }
  class checklist_arquivo {
    +json marcas
  }

  PedidoAPI --> PortalFranqueado : rotas sem /db
  PedidoAPI --> pedido : GET /db/pedidos
  PedidoAPI --> recurso : GET /db/pedidos/:id
  PedidoAPI --> pedido_custo : custos
  PedidoAPI --> venda : venda
  PedidoAPI --> recurso : valorFrete logistica_detalhe

  pedido "1" --> "*" pedido_item : contem
  pedido "1" .. "0..1" venda : planilha
  pedido "1" .. "0..1" pedido_custo : custos
  pedido "1" .. "*" transacao_pedido : extrato
  pedido "1" .. "*" estoque_movimento : pedido_id
  pedido "1" .. "0..1" checklist_pos_venda : marcas
  pedido "1" .. "0..1" checklist_arquivo : legado
  pedido "1" .. "0..1" recurso : pedido_detalhe / logistica_detalhe
```

`GET /pedidos` e `GET /pedidos/:id` leem o portal ao vivo e **anexam** `custos`, `venda` e `valorFrete` do Postgres. Não substituem o pedido do portal.  
`PUT /pedidos/:id/custos` grava só `fornetech.pedido_custo` (campos enviados).  
Carga das planilhas: `scripts/importar-custos-vendas.mjs` (pedido que já tem custo só recebe campo vazio) e `scripts/importar-custos-comissao.mjs`.

## Diagrama de classes — funil (`portal_franqueado`)

```mermaid
classDiagram
  direction TB

  class franquia {
    +int id PK
    +text nome
  }
  class vendedor {
    +bigint id PK
    +int franquia_id FK
    +text nome
  }
  class cliente {
    +bigint id PK
    +int franquia_id FK
    +text cnpj
    +text nome
  }
  class orcamento {
    +bigint id PK
    +int franquia_id PK
    +bigint vendedor_id FK
    +bigint cliente_id FK
  }
  class pedido {
    +bigint id PK
    +bigint orcamento_id FK
    +bigint vendedor_id FK
    +bigint cliente_id FK
  }
  class pedido_item {
    +bigint pedido_id PK_FK
    +int seq PK
  }
  class nota_fiscal {
    +bigint id PK
    +bigint cliente_id FK
  }
  class nota_fiscal_xml {
    +bigint nota_id PK_FK
    +text xml
  }
  class conta_receber {
    +bigint id PK
    +bigint nota_id FK
    +bigint pedido_id FK
    +bigint cliente_id FK
  }
  class faturamento_linha {
    +bigint id PK
    +text pedido
    +text nota
  }
  class chamado {
    +bigint id PK
    +jsonb payload
  }
  class notificacao {
    +bigint id PK
    +jsonb payload
  }
  class recurso {
    +text tipo PK
    +text chave PK
    +jsonb payload
  }

  franquia "1" --> "*" vendedor
  franquia "1" --> "*" cliente
  franquia "1" --> "*" orcamento
  franquia "1" --> "*" pedido
  franquia "1" --> "*" recurso
  vendedor "1" --> "*" orcamento
  vendedor "1" --> "*" pedido
  cliente "1" --> "*" orcamento
  cliente "1" --> "*" pedido
  cliente "1" --> "*" nota_fiscal
  cliente "1" --> "*" conta_receber
  orcamento "1" --> "*" pedido
  pedido "1" --> "*" pedido_item
  pedido "1" --> "*" conta_receber
  nota_fiscal "1" --> "0..1" nota_fiscal_xml
  nota_fiscal "1" --> "*" conta_receber
```

`recurso.tipo`: `cliente`, `cliente_detalhe`, `cliente_historico`, `orcamento_detalhe`, `orcamento_historico`, `pedido_detalhe`, `logistica`, `logistica_detalhe`, `transportadora`, `transportadora_detalhe`, `produto`, `nota_detalhe`, `fatura_detalhe`, `boleto`, `faturamento_vendedor`, `fluxo`.

DDL: [`../sql/schema-normalizado.sql`](../sql/schema-normalizado.sql), [`../sql/schema-recurso.sql`](../sql/schema-recurso.sql).

## Diagrama de classes — dados próprios (`fornetech` + `pos_venda`)

```mermaid
classDiagram
  direction TB

  class venda {
    +bigint pedido UK
  }
  class pedido_custo {
    +bigint pedido PK
  }
  class estoque_item {
    +bigint id PK
    +text produto UK
  }
  class estoque_movimento {
    +bigint id PK
    +bigint item_id FK
    +bigint pedido_id
  }
  class categoria_transacao {
    +bigint id PK
    +text nome UK
  }
  class regra_categoria {
    +bigint id PK
    +bigint categoria_id FK
  }
  class transacao_bancaria {
    +bigint id PK
    +bigint categoria_id FK
    +text hash UK
  }
  class transacao_pedido {
    +bigint transacao_id PK_FK
    +bigint pedido_id PK
  }
  class perfil {
    +bigint id PK
    +text escopo
    +text[] permissoes
  }
  class usuario {
    +bigint id PK
    +bigint perfil_id FK
    +text vendedor_nome
  }
  class checklist {
    +bigint pedido_id PK
    +jsonb marcas
  }

  estoque_item "1" --> "*" estoque_movimento
  categoria_transacao "1" --> "*" regra_categoria
  categoria_transacao "1" --> "*" transacao_bancaria
  transacao_bancaria "1" --> "*" transacao_pedido
  perfil "1" --> "*" usuario
```

Tabelas `fornetech` e `pos_venda` nascem no primeiro uso (`src/vendas.js`, `src/pedido-custos.js`, `src/estoque.js`, `src/transacoes.js`, `src/usuarios.js`, `src/pos-venda.js`).

## Rotas → base

### Portal ao vivo (sem `/db`)

| Rota | Base | Código |
|---|---|---|
| `GET /orcamentos` | portal `page=orcamentos` | `src/index.js` |
| `GET /orcamentos/:id` `/historico` | portal | `src/portal-gets.js` |
| `GET /pedidos` | portal `page=pedidos` + itens; anexa `fornetech.pedido_custo`, `fornetech.venda`, `recurso` `logistica_detalhe` | `src/index.js`, `src/pedido-custos.js`, `src/frete-logistica.js` |
| `GET /pedidos/:id` | portal `pedidos_edicao` + itens; mesmos anexos | idem |
| `PATCH /pedidos/:id` | portal `ajax/pedidos/salvar.php` (`enviar=0`) | `src/pedido-editar.js` |
| `GET /notas-fiscais` | portal | `src/index.js` |
| `GET /notas-fiscais/:id` `/pdf` `/xml` | portal | `src/portal-gets.js` |
| `GET /faturas` | portal; `contato=1` usa cache de pedido | `src/index.js` |
| `GET /faturas/:id` | portal | `src/portal-gets.js` |
| `GET /contas-a-pagar` `/:id` | portal `page=contasapagar` | `src/portal-gets.js`, `src/parse-contas-pagar.js` |
| `GET /royalties` `/:id` | portal contas a pagar, categoria `ROYALTIES` | idem |
| `GET /faturamento` `/vendedores` `/excel` `/pdf` | portal | `src/index.js`, `src/portal-gets.js` |
| `GET /dashboard/resumo` | portal faturamento | `src/index.js` |
| `GET /fluxo-previsto` | portal | `src/index.js` |
| `GET /chamados` `/notificacoes` | portal | `src/index.js` |
| `GET /clientes` `/:id` `/:id/historico` | portal | `src/portal-gets.js` |
| `GET /logistica` `/:id` | portal + status de `pos_venda.checklist` + custos dos itens (`pedido_detalhe`, planilha, `logistica_detalhe`) | `src/portal-gets.js`, `src/logistica-status.js`, `src/logistica-valores.js` |
| `GET /transportadoras` `/:id` | portal | `src/portal-gets.js` |
| `GET /produtos` `/:id` | portal | `src/portal-gets.js` |
| `GET /boletos` `/:id/pdf` | portal | `src/portal-gets.js` |
| `GET /checklist` `PATCH /checklist/:pedidoId` | portal (lista/itens) + `checklist.json` | `src/checklist.js` |
| `GET /pos-venda/checklist*` | portal (pedido/itens) + `pos_venda.checklist` | `src/pos-venda.js` |
| `PATCH /pos-venda/checklist/:pedidoId` | `pos_venda.checklist` | `src/pos-venda.js` |

### Postgres `/db` (mesmo contrato, sem ir ao portal)

| Rota | Tabela |
|---|---|
| `GET /db/health` | contagens em `portal_franqueado.*` |
| `GET /db/sync-status` | contagens `recurso` + funil; log em `/var/log/connect-max-api`; progresso em `/var/lib/connect-max-api/sync-progress.json` |
| `GET /db/dashboard/resumo` | `faturamento_linha` |
| `GET /db/dashboard/funil` | `orcamento`, `pedido`, `nota_fiscal`, `boleto`, `conta_receber` agregados, sem `EXTRACT_LIMIT` |
| `GET /db/dashboard/meses` | `orcamento`, `pedido`, `faturamento_linha` agregados por mês, sem `EXTRACT_LIMIT` |
| `GET /db/orcamentos` | `orcamento` |
| `GET /db/orcamentos/:id` `/historico` | `recurso` (`orcamento_detalhe` / `orcamento_historico`) |
| `GET /db/pedidos` | `pedido` + `orcamento`; anexa custos, venda, `valorFrete` |
| `GET /db/pedidos/:id` | `recurso` (`pedido_detalhe`) ou `pedido_item`; mesmos anexos |
| `GET /db/notas-fiscais` | `nota_fiscal` |
| `GET /db/notas-fiscais/:id` | `recurso` (`nota_detalhe`) |
| `GET /db/notas-fiscais/:id/xml` | `nota_fiscal_xml` (preenchido pelo passo `nota_xml` do `sync-faltantes`) |
| `GET /db/faturas` | `conta_receber` |
| `GET /db/faturas/:id` | `recurso` (`fatura_detalhe`) |
| `GET /db/faturamento` | `faturamento_linha` |
| `GET /db/faturamento/meses` | `faturamento_linha` agregado por mês, sem `EXTRACT_LIMIT` |
| `GET /db/faturamento/vendedores` | `recurso` (`faturamento_vendedor`) |
| `GET /db/fluxo-previsto` | `recurso` (`fluxo`) |
| `GET /db/chamados` `/db/notificacoes` | `chamado` / `notificacao` (`payload`) |
| `GET /db/clientes` `/:id` `/historico` | `recurso` |
| `GET /db/logistica` `/:id` | `recurso` + status `pos_venda.checklist` + custos dos itens; lista vazia na réplica cai no portal ao vivo |
| `GET /db/transportadoras` `/:id` | `recurso` |
| `GET /db/produtos` `/:id` | `recurso` (`produto`) |
| `GET /db/boletos` | `recurso` (`boleto`) |

Não existem em `/db` (501): PDF de nota/boleto, `/faturamento/excel|pdf`.

### Dados próprios Fornetech

| Rota | Tabela |
|---|---|
| `GET/POST /vendas` `GET /vendas/resumo` `GET/PATCH /vendas/:pedido` | `fornetech.venda` + `valorFrete` de `recurso` |
| `GET/PUT /pedidos/:id/custos` | `fornetech.pedido_custo` + `valorFrete` |
| `GET/POST /estoque` `GET /estoque/resumo` `GET/PATCH /estoque/:id` | `fornetech.estoque_item` |
| `GET/POST /estoque/:id/movimentos` | `fornetech.estoque_movimento` |
| `GET /transacoes` `/:id` `PATCH /transacoes/:id` | `transacao_bancaria` + `categoria_transacao` |
| `PUT /transacoes/:id/pedidos` `GET /transacoes/pedidos/:id` | `transacao_pedido` |
| `GET /transacoes/:id/sugestoes` `GET /transacoes/custos` | `transacao_bancaria` + `transacao_pedido` |
| `POST /transacoes/importar` `POST /transacoes/recategorizar` | `transacao_bancaria` + `regra_categoria` |
| `GET/POST /transacoes/categorias` `PATCH …/:id` | `categoria_transacao` |
| `GET/POST /transacoes/regras` `DELETE …/:id` | `regra_categoria` |
| `POST /auth/login` `GET /auth/me` `POST /auth/senha` | `fornetech.usuario` + `perfil` |
| `GET /admin/permissoes` | catálogo em `src/rbac.js` (sem tabela) |
| `GET /admin/vendedores` | `portal_franqueado.vendedor` / nomes do funil |
| `GET/POST /admin/perfis` `PATCH/DELETE /admin/perfis/:id` | `fornetech.perfil` |
| `GET/POST /admin/usuarios` `GET/PATCH /admin/usuarios/:id` | `fornetech.usuario` |
| `GET /campanhas` `GET /campanhas/:id` `GET /campanhas/:id/destinatarios` | `fornetech.campanha` + `campanha_envio` (carga de `email_marketing` via `migrar-campanhas-email.mjs`) |

### Sem base de negócio

`GET /health`, `/`, `/catalog`, `/docs`, `/openapi.json`, `/openapi.yaml`, `/dashboard`, `/financeiro`, `/sync`, `/processos`, HTML de `/pedidos`. `PUT /processos` grava o HTML da tela (API key).

Auth: `API_KEY` (serviço) ou Bearer do login. Públicos: `/health`, `/docs`, OpenAPI, HTML de `/dashboard`, `/financeiro`, `/sync` e `GET /processos`. `PUT /processos` exige chave. Escopo `proprio` só lê `/db` filtrado pelo vendedor da conta.

## Caminho inverso

Apagar este arquivo e o link em [`../README.md`](../README.md).  
O diagrama só de tabelas continua em [`diagrama-classes.md`](diagrama-classes.md).  
Nenhuma tabela, rota ou linha de pedido foi alterada para gerar este relatório.

**Antes (campanhas):** `/processos` não lia o DB `email_marketing`. **Rollback da carga:** `DELETE FROM fornetech.campanha WHERE origem_email_id IS NOT NULL`.
