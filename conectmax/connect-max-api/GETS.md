# GETs de busca de dados — Portal Franqueado

**Produção:** https://connect-max-api.laerciogermano.com · UI Swagger [`/docs`](https://connect-max-api.laerciogermano.com/docs) (auth API key)  
**Contrato OpenAPI (entradas/saídas):** [`openapi.yaml`](openapi.yaml) · [`openapi.json`](openapi.json)  
**Dashboard funil:** [`/dashboard`](https://connect-max-api.laerciogermano.com/dashboard), Sistema → Dashboard e Financeiro → Dashboard financeiro em [`/processos`](https://connect-max-api.laerciogermano.com/processos) (Orçamento → Pedido → NF → Boleto → Contas a receber → Quitadas → Atrasados). Totais: `GET /db/dashboard/funil` (sem o teto de 50). No Dashboard financeiro o funil aparece em barras (quantidade e valor), o topo compara os anos e cada ano tem os próprios meses; o hover mostra o detalhe do mês. **Antes:** `/dashboard` somava as listas cortadas em 50; `/processos` Dashboard só mostrava o faturamento do mês; o relatório financeiro não tinha o funil. **Rollback:** remover `/dashboard/funil` em `src/db-portal.js`, o bloco `#funil` e `#dfFunil` de `processos.html`.  
**Fluxo de caixa previsto:** Financeiro → Fluxo previsto em [`/processos`](https://connect-max-api.laerciogermano.com/processos). Rotas `GET/POST /fluxo-caixa`, `GET /fluxo-caixa/resumo`, `GET /fluxo-caixa/dias?mes=aaaa-mm`. Não confundir com `GET /fluxo-previsto` (portal). **Antes:** só o fluxo do portal. **Rollback:** ver README (`/fluxo-caixa`).
**Progresso da extração:** [`/sync`](https://connect-max-api.laerciogermano.com/sync) (HTML público; `GET /db/sync-status` com chave). Contagens no Postgres e cauda do log com horário de Brasília; não consulta o portal. Inclui a etapa **XML da nota** (`nota_fiscal_xml`). **Antes:** o sync não baixava XML; `/sync` não tinha essa linha. **Rollback:** apagar `sync.html`, `src/sync-status.js` e as rotas `/sync` e `/db/sync-status`; XML: ver README (`nota_xml`).  
**Tela Fornetech:** [`/processos`](https://connect-max-api.laerciogermano.com/processos) (HTML público; dados com API key). Botões **Exportar HTML** e **Deploy** na própria tela: o GET baixa o arquivo; `PUT /processos` (API key) publica um HTML novo, com backup em `.processos-backups/`. Tabelas com rolagem: cursor de mão e arrastar para navegar; Vendas tem **Expandir**. Em Vendas, clique na linha abre o pedido; no pedido, **Venda** volta aos custos. **Antes:** só arquivo local; publicar exigia o script de deploy; tabelas só com barra de rolagem; em Vendas só o nº abria a venda. **Rollback:** apagar `processos.html`, a rota `/processos` e `PUT /processos`; para o arraste e o clique da linha, ver o README.  
**Seção Pedidos:** [`/pedidos`](https://connect-max-api.laerciogermano.com/pedidos) no browser (`Accept: text/html`, página pública). JSON da mesma rota segue com API key. Lista: `GET /db/pedidos`. Ao abrir um pedido, itens e `fornecedores[]` vêm de `GET /pedidos/:id`. **Rollback da página:** apague [`pedidos.html`](pedidos.html) e o branch `wantsHtml` em [`src/index.js`](src/index.js).  
**Escopo:** só **ConnectMax Campinas** (`franquia_id=9`); teto **50** itens/resposta (`EXTRACT_LIMIT`, sem query)

Fonte viva: `https://franqueado.conectmax.com/franqueado/?page=…` (HTML + sessão `PHPSESSID`).  
Não há REST JSON oficial; a “API” prática é **GET na página** (ou export ajax). Mutações (status, quitar, duplicar) ficam de fora deste mapa.

Base: `GET /franqueado/?page=<tela>&…`

## Catálogo (listagens)

| Tela UI | `page` | O que retorna | Filtros GET | Paginação | Export GET (ajax) | API local |
|---|---|---|---|---|---|---|
| Contas a receber | `contasareceber` | Faturas / títulos (status, vencimento, NF, pedido, cliente, CNPJ, valor) | `data_inicial`, `data_final`, `status`, `id_franqueado_rel`, `contato` | 1 página (lista grande no HTML) | `ajax/contasareceber/relatorio_excel.php` | **`GET /faturas`** (`contato=1` → email/tel) |
| Pedido detalhe | `pedidos_edicao` | Contato da venda (`email`, `telefone`) | `id_pedido`, `action=visualizar` | — | — | **`GET /pedidos/:id`** |
| Pedido itens | `ajax/pedidos/produtos.php` (POST) | Linhas: produto, NCM, qtd, valor, lucro, total; em cada item `fornecedores[]` (qtd, custo, frete, fornecedor, forma de pagamento) | `id_pedido` | — | — | embutido em **`GET /pedidos/:id`** e `GET /pedidos?itens=1` |
| Orçamentos | `orcamentos` | Orçamentos (status, cliente, vendedor, total) | `data_inicial`, `data_final`, `status`, `id_vendedor`, `cliente`, `cnpj_cpf`, `orcamento`, `nome`, `valor` | `current_page` / `all` | — | **`GET /orcamentos`** |
| Pedidos | `pedidos` | Pedidos (status, cliente, vendedor, total) + `custos`/`venda` das planilhas no pedido e em cada item | `data_inicial`, `data_final`, `status`, `id_vendedor`, `id_pedido`, `cliente`, `cnpj`, `ordem_compra`, `valor`, `id_franqueado_rel` | `current_page` / `all` | — | **`GET /pedidos`** · **`GET /db/pedidos`** |
| Notas fiscais | `notas_fiscais` | NFs (status, nº, cliente, data, transportadora, total) | `data_inicial`, `data_final`, `status`, `tipo`, `id_vendedor`, `id_transportadora`, `cfop[]`, `uf`, `entrada_saida`, `natureza`, `finalidade`, `id_franqueado_rel` | `current_page` / `all` | `ajax/notas_fiscais/pdf.php`, `xml.php`, `exportar_pdf.php`, `exportar_xml.php`, `relatorio.php` | **`GET /notas-fiscais`** |
| Faturamento | `faturamento` | Totais por vendedor (HTML); detalhe NF×pedido no Excel | `data_inicial`, `data_final`, `id_vendedor`, `id_franqueado_rel` | — | `ajax/faturamento/relatorio_excel.php`, `relatorio_pdf.php` | **`GET /faturamento`** |
| Fluxo previsto | `fluxo_previsto` | Projeção do mês | `data` (`YYYY-MM`) | — | — | **`GET /fluxo-previsto`** |
| Chamados | `chamados` | Chamados de suporte | `data_inicial`, `data_final`, `status`, `assunto`, `chamado`, `envolvidos` | — | — | **`GET /chamados`** |
| Notificações | `notificacoes` | Inbox | `data_inicial`, `data_final` | — | `painel/ajax/notificacao.php` (poll) | **`GET /notificacoes`** |
| Dashboard | `dashboard` | Home / shell (sem grid de dados) | — | — | — | só navegação |

## Cadastros, logística e detalhes

Mapeado no portal em 16/12/2026 (CDP germano, conta com menu completo). Código: [`src/portal-gets.js`](src/portal-gets.js).

| Tela UI | Origem no portal | API local | Filtros |
|---|---|---|---|
| Clientes | `page=clientes` | `GET /clientes` | `pagina`, `razao_social`, `nome_fantasia`, `cnpj_cpf`, `grupo`, `ordenar`, `id_vendedor`, `data_inicial`, `data_final` |
| Cliente | `page=clientes_edicao&id_cliente=` | `GET /clientes/:id` | — |
| Cliente histórico | `page=clientes_historico&id_cliente=` | `GET /clientes/:id/historico` | `data_inicial`, `data_final` |
| Orçamento | `page=orcamentos_edicao` + `ajax/orcamentos/produtos.php` (POST, leitura) | `GET /orcamentos/:id` | — |
| Orçamento histórico | `page=orcamento_historico` | `GET /orcamentos/:id/historico` | — |
| Pedido | `page=pedidos_edicao` | `GET /pedidos/:id` (formulário completo em `pedido.campos`) | — |
| Logística | `page=logistica` | `GET /logistica` | `pagina`, `pedido`, `nota`, `cliente`, `ordemdecompra`, `valor`, `logistica`, `cep`, `codigo_rastreio`, `id_vendedor`, `data_inicial`, `data_final`. Cada pedido traz `itens[]` (custo de cada produto), `custoProdutos`, `freteFornecedor`, `valorFrete`, `custoTotal`. **Antes:** só `valor` da venda. |
| Logística do pedido | `ajax/logistica/{rastreio,frete,emails,observacao,anexos,historico}.php` (POST, só renderizam o modal) | `GET /logistica/:idPedido` | mesmos custos do pedido |
| Transportadoras | `page=transportadoras` | `GET /transportadoras` | — |
| Transportadora | `page=transportadoras_edicao` | `GET /transportadoras/:id` | — |
| Produtos | `page=produtos` | `GET /produtos` | `pagina`, `nome`, `codigo` |
| Produto | `page=produtos_edicao&action=ver` | `GET /produtos/:id` | — |
| Nota fiscal | `page=notas_fiscais_edicao` | `GET /notas-fiscais/:id` | — |
| DANFE / XML | `ajax/notas_fiscais/pdf.php`, `xml.php` | `GET /notas-fiscais/:id/pdf`, `/xml` | XML: `GET /db/notas-fiscais/:id/xml` depois do passo `nota_xml` |
| Conta a receber | `page=contasareceber_edicao&id_conta=` | `GET /faturas/:id` | — |
| Contas a pagar | `page=contasapagar` | `GET /contas-a-pagar` | `data_inicial`, `data_final`, `status`, `valor`, `titulo`, `id_categoria`, `categoria` |
| Conta a pagar | `page=contasapagar_edicao&id_conta=` | `GET /contas-a-pagar/:id` | — |
| Royalties | `page=contasapagar` + categoria `ROYALTIES` | `GET /royalties` | mesmos de contas a pagar, sem `categoria` |
| Royalty | `page=contasapagar_edicao&id_conta=` | `GET /royalties/:id` | — |

Detalhe por id só responde se o registro é de Campinas (aparece na listagem da sessão ou o formulário traz `id_franqueado=9`); produtos são catálogo, sem essa checagem.

**Royalties no portal (19/12/2026):** o pedido, a NF e o faturamento **não** trazem royalties. O valor está em **Contas a pagar**, categoria `ROYALTIES` (`id_categoria=24` nesta sessão). Três títulos, todos quitados: 05/08/2025 R$ 7.261,82 (`ROY REF JUN`); 05/09/2025 R$ 2.246,72; 06/10/2025 R$ 1.057,04. Em 2026 a lista vem vazia. A linha `ROYALTIES` do fluxo previsto existe, sem valor lançado nos meses vistos. `GET /royalties` lê esses títulos. **Antes:** a API não lia `page=contasapagar`. **Rollback:** remover `/contas-a-pagar*` e `/royalties*` de `src/portal-gets.js` e apagar `src/parse-contas-pagar.js`.

**Cuidado:** `ajax/orcamentos/duplicar.php` e `ajax/pedidos/duplicar.php` são links GET no portal, mas **criam** orçamento/pedido. Não incluir em crawler nem em rota de leitura. `ajax/logistica/etiqueta.php` não foi mapeado.

## Valores de `status` (quando aplicável)

| `page` | Valores |
|---|---|
| `orcamentos` | Em aberto, Aprovado, Reprovado, Contra proposta, Cancelado, Enviado |
| `pedidos` | Rascunho, Em análise, Aprovado, Reprovado, Cancelado, Faturado |
| `notas_fiscais` | aguardando, cancelado, rejeitado, enviado |
| `contasareceber` | Aberta, Quitada, Vencida, Próxima ao vencimento, Estornada, Falta arquivo |
| `chamados` | iniciado, em andamento, finalizado |

## Detalhe (GET por id)

| `page` | Params | Uso |
|---|---|---|
| `orcamentos_edicao` | (edição) | formulário de orçamento |
| `orcamento_historico` | `id_orcamento` | histórico |
| `pedidos_edicao` | `id_pedido`, `action=visualizar` | detalhe pedido |
| `pedidos_cancelamento` | — | fluxo cancelamento |
| `contasareceber_edicao` | `id_conta` | detalhe título/fatura |
| `chamados_edicao` | — | detalhe chamado |
| `notas_fiscais` + links | `id_nota` via ajax PDF/XML | arquivo da NF |

## Ajax GET só de leitura (busca / arquivo)

| Endpoint | Dados |
|---|---|
| `/franqueado/ajax/contasareceber/relatorio_excel.php` | XLS(HTML) contas a receber |
| `/franqueado/ajax/faturamento/relatorio_excel.php` | XLS: totais por vendedor **+** linhas Nota/Pedido/Data/Total |
| `/franqueado/ajax/faturamento/relatorio_pdf.php` | PDF faturamento |
| `/franqueado/ajax/notas_fiscais/pdf.php?id_nota=` | PDF DANFE |
| `/franqueado/ajax/notas_fiscais/xml.php?id_nota=` | XML NF-e |
| `/franqueado/ajax/notas_fiscais/exportar_pdf.php` | export lote PDF |
| `/franqueado/ajax/notas_fiscais/exportar_xml.php` | export lote XML |
| `/franqueado/ajax/notas_fiscais/relatorio.php` | relatório NF |
| `/franqueado/ajax/boletos/boleto.php?id_boleto=` | boleto (a partir da linha em CR) |
| `/painel/ajax/notificacao.php` | poll de notificações |

## Fora do mapa (não são busca)

Boletos: `page=boletos` → **`GET /boletos`** · `ajax/boletos/boleto.php?id_boleto=` → **`GET /boletos/:id/pdf`**. Não expostos (escrita): `ajax/boletos/banco.php`, `cancelar.php`, `status.php`, `status_manual.php`, `POST page=boletos_edicao` e o GET destrutivo `page=boletos&excluir[]=`.

Faturamento: select de `page=faturamento` → **`GET /faturamento/vendedores`** · `ajax/faturamento/relatorio_excel.php` → **`GET /faturamento/excel`** · `relatorio_pdf.php` → **`GET /faturamento/pdf`**.

POST/ações: `ajax/login.php`, `orcamentos/status|duplicar|gerarpedido`, `pedidos/status|cancelar|duplicar`, `contasareceber/quitar|status`, `notas_fiscais/gerar_pedido|deletar_arquivos`, `active.php`, `salvar_ordem_registros.php`, `notificacao_ler.php`, `painel/ajax/chamados/*`.

## Exemplo curl (portal direto)

```bash
# sessão
curl -c ~/.config/conectmax-franqueado/cookies.txt -b ~/.config/conectmax-franqueado/cookies.txt \
  -X POST -d 'usuario=…&senha=…' \
  https://franqueado.conectmax.com/franqueado/ajax/login.php

# faturas
curl -b ~/.config/conectmax-franqueado/cookies.txt -G \
  --data-urlencode 'page=contasareceber' \
  --data-urlencode 'data_inicial=01/01/2026' \
  --data-urlencode 'data_final=06/11/2026' \
  'https://franqueado.conectmax.com/franqueado/'
```

## Caminho inverso

- Remover este mapa: apagar `GETS.md` e links no README / `portal-franqueado.md`
- Remover só um GET: tire a rota em `src/index.js` + linha neste mapa / `catalog.js`

## Filtros e rotas do board Fornetech (2026-12-16)

| Rota | O que faz |
|------|-----------|
| `GET /notas-fiscais?detalhes=1` | cada nota ganha `detalhe` com `produtos` (CFOP, NCM, CEST) e `parcelas` |
| `GET /notas-fiscais/:id` | agora inclui `produtos` e `parcelas` (AJAX `produto.php?id_produto_nota` e `fatura.php?id_fatura`) |
| `GET /produtos?com_ncm=1` | produtos com NCM (`0` = sem); continuar por `proximaPagina` |
| `GET /pedidos?numero=17338` | pedido pelo número, em todo o período |
| `GET /faturas?pedido=17257` | faturas de um pedido, em todo o período |
| `GET /dashboard/resumo` | faturamento e ranking de vendedores (mês atual por padrão) |
| `GET /db/faturamento/meses` | totais de NF por mês, todos os anos da réplica, sem o teto de 50. Sem datas: histórico inteiro. **Antes:** só `/db/faturamento` (lista cortada em 50). **Rollback:** remover a rota em `src/db-portal.js`. |
| `GET /db/dashboard/funil` | funil com totais reais (orçamentos, pedidos, NF, boletos, faturas, quitadas, atrasados). Sem datas: histórico inteiro. **Antes:** listas `/db/*` cortadas em 50. **Rollback:** remover a rota em `src/db-portal.js`. |
| `GET /db/dashboard/meses` | orçamentos, pedidos e faturamento por mês, sem o teto de 50. Sem datas: histórico inteiro. **Rollback:** remover a rota em `src/db-portal.js`. |
| `GET /checklist?pedidos=17348,17349` | marcações da equipe (guardadas na API, não no portal) |
| `PATCH /checklist/:pedidoId` | grava marcações, com `versao` e 409 em conflito |

## Pós-venda · Ped. Checklist (2026-12-17)

Híbrido: pedido e itens do portal; marcações no Postgres (`pos_venda.checklist`). Regras e campos em `/docs`.

| Rota | O que faz |
|------|-----------|
| `GET /pos-venda/checklist` | pedidos com etapa, progresso e itens; filtros `etapa`, `vendedor`, `busca`, `limite`, `offset` |
| `GET /pos-venda/checklist/:pedidoId` | um pedido, com itens lidos do portal na hora |
| `PATCH /pos-venda/checklist/:pedidoId` | marca/desmarca; 422 se a etapa não está liberada, 409 se a `versao` está velha |

O relatório de faturamento (`ajax/faturamento/relatorio_excel.php`) só responde com `id_franqueado` na URL.
