# Connect Max API

API publicada que expõe os **GETs de leitura** do [Portal do Franqueado](https://franqueado.conectmax.com/) em JSON, com autenticação por token de aplicação.

- **PRD:** [`docs/prd.md`](docs/prd.md)
- **Mapa GETs:** [`GETS.md`](GETS.md)
- **Diagrama de classes (tabelas):** [`docs/diagrama-classes.md`](docs/diagrama-classes.md)
- **Relatório APIs × bases:** [`docs/relatorio-apis-bases.md`](docs/relatorio-apis-bases.md) — cada rota e a base por trás, com diagrama de classes. **Caminho inverso:** apagar o arquivo e este link.
- **OpenAPI:** [`openapi.yaml`](openapi.yaml) · UI `/docs`

## Produção (Contabo)

| Item | Valor |
|------|--------|
| URL | https://connect-max-api.laerciogermano.com |
| Docs | https://connect-max-api.laerciogermano.com/docs |
| Código | `/opt/connect-max-api` |
| Env | `/srv/connect-max-api/.env` |
| Unit | `connect-max-api` |
| Porta | `127.0.0.1:4182` |

Auth: `Authorization: Bearer <API_KEY>` ou `X-API-Key: <API_KEY>`.  
Públicos: `/health`, `/docs`, `/openapi.json`, `/openapi.yaml`, HTML de `/dashboard`, `/financeiro`, `/sync` e `/processos` (tela Fornetech). Demais rotas exigem chave (no Swagger: **Authorize**).  
**Progresso da extração:** [`/sync`](https://connect-max-api.laerciogermano.com/sync) lê `GET /db/sync-status` (Postgres + log; não vai ao portal). O log e o topo da tela mostram o horário de Brasília. **Antes:** o andamento só existia no log do `sync-faltantes`, sem hora nas linhas `… n/total`. **Rollback:** apagar `sync.html`, `src/sync-status.js`, a rota `/sync` e `/db/sync-status`.
**Antes:** `/dashboard` devolvia 401 (o HTML passava pelo mesmo gate da API). **Rollback:** tire `/dashboard` e `/financeiro` de `PUBLIC_PATHS` em `src/auth.js`.  
**Tela de processos:** [`/processos`](https://connect-max-api.laerciogermano.com/processos) serve [`processos.html`](processos.html) (cópia de `Trello/Fornetech/conectmax-processos(5).html`). **Antes:** a tela só existia como arquivo local. **Rollback:** apagar `processos.html`, a rota `/processos` em `src/index.js` e `/processos` de `PUBLIC_PATHS`.  
**Tabelas (puxar e expandir):** nas áreas com rolagem (`.ven-rol`, `.it-rol`, `.grid-ped.ck`, `.detail`, `.tab-puxa`) o cursor vira mão e arrastar move a tabela. Em Vendas, **Expandir** abre a tabela em tela cheia; **Recolher** ou Esc volta. **Antes:** só a barra de rolagem. **Rollback:** tirar `ligarPuxar`, `venExpandir`, o botão `#venExp` e o CSS de `grab` / `.ven-cheia` em `processos.html`.  
**Vendas (abrir o pedido):** clique em qualquer célula da linha (ou no nº) abre o pedido (`abrirPedApi` / `GET /pedidos/:id`). No pedido, **Venda** volta ao detalhe de custos daquela linha. Arrastar a tabela continua só rolando. **Antes:** só o nº do pedido abria o detalhe da venda. **Rollback:** tirar `venAbrirPed`, o `onclick` da `<tr>` e o botão **Venda** em `mostrarPedApi`; o nº volta a chamar `abrirVen`.  
**Exportar / Deploy na tela:** **Exportar HTML** baixa o `processos.html` publicado. **Deploy** envia um HTML com `PUT /processos` (chave da API) e grava o arquivo; a versão anterior fica em `.processos-backups/`. `GET /processos` continua público; `PUT` exige `API_KEY`. Sem restart: o próximo GET já lê o arquivo novo. **Antes:** publicar a tela exigia `./deploy/atualizar-backend.sh`. **Rollback do HTML publicado:** copiar o backup de `.processos-backups/` para `processos.html`. **Rollback da rota:** remover `PUT /processos`, `src/processos-html.js` e os dois botões.  
CORS: `Access-Control-Allow-Origin: *` (qualquer domínio).

**Isolamento:** só **ConnectMax Campinas** (`FRANQUIA_ID=9`). Query `franquia_id` / `id_franqueado*` é ignorada; `/db/*` só Campinas; pedido de outra unidade → 403.  
**Seção Pedidos:** browser em [`/pedidos`](https://connect-max-api.laerciogermano.com/pedidos) (`Accept: text/html`) — lista via `GET /db/pedidos`; ao abrir um pedido, itens e linhas de fornecedor via `GET /pedidos/:id` (portal). A chave fica no `sessionStorage` do browser; o JSON `GET /pedidos` não muda. **Rollback da página:** remover `pedidos.html` e `wantsHtml` em `src/index.js`.  
**GETs de cadastros e logística:** `/clientes`, `/logistica`, `/transportadoras`, `/produtos` e detalhes por id (orçamento, nota com PDF/XML, fatura). Lista em [`GETS.md`](GETS.md). **Rollback:** remover `handlePortalGet` e `PORTAL_GETS` de `src/index.js` e apagar `src/portal-gets.js`.  
**Boletos:** `GET /boletos` (filtros do portal + `pagina`) e `GET /boletos/:id/pdf`, só leitura, em `src/portal-gets.js`. No portal, `?page=boletos&excluir[]=ID` apaga registro: não repassar query livre. **Rollback:** remover as duas entradas `/boletos` de `ROTAS`.  
**Relatórios de faturamento:** `GET /faturamento/vendedores`, `/faturamento/excel` e `/faturamento/pdf` (`data_inicial`, `data_final`, `id_vendedor`), em `src/portal-gets.js`. Os arquivos vêm inteiros do portal, sem o teto `EXTRACT_LIMIT`. **Rollback:** remover as três entradas `/faturamento/*` de `ROTAS`.  
**Itens:** `GET /pedidos/:id` e `GET /pedidos?itens=1` trazem `itens[].fornecedores[]` (linhas do "Ver mais": quantidade, custo, frete, fornecedor, forma de pagamento).  
**Edição:** `PATCH /pedidos/:id` com JSON dos campos a mudar, ex. `{"telefone":"(19) 99999.9999"}`; `?dry_run=1` devolve o diff sem salvar. Remonta o formulário do portal e chama `ajax/pedidos/salvar.php` sempre com `enviar=0` (nunca envia o pedido). Pedido travado no portal → 409. Campos aceitos: `CAMPOS_EDITAVEIS` em `src/pedido-editar.js`. **Rollback:** remover a rota PATCH em `src/index.js`.  
**Checklist:** `GET /checklist` e `PATCH /checklist/:pedidoId` guardam as marcações em `/var/lib/connect-max-api/checklist.json` (o portal não tem esses campos; o arquivo fica fora de `/opt`, então o deploy não o apaga). `idProduto` é o id da linha do item no pedido: único (conferido em 50 pedidos / 82 itens) e reenviado ao portal na edição. **Rollback:** remover as duas rotas em `src/index.js` e apagar `src/checklist.js`.  
**Pós-venda (Ped. Checklist):** `GET /pos-venda/checklist`, `GET` e `PATCH /pos-venda/checklist/:pedidoId`. Pedido e itens vêm do portal; marcações ficam no Postgres, schema `pos_venda` (criado sozinho no primeiro uso). Travas das etapas em `src/pos-venda-regras.js`. O `/checklist` acima continua igual; suas marcações são copiadas para o banco quando o pedido entra no `pos_venda`, sem sincronia depois disso. **Rollback:** remover as três rotas em `src/index.js` e apagar `src/pos-venda*.js`; `DROP SCHEMA pos_venda CASCADE` só se quiser descartar as marcações.  
**Faturamento:** **Antes:** `/faturamento` chamava o relatório sem `id_franqueado` (o `fetchAjax` removia o parâmetro) e não recebia os dados. **Depois:** o parâmetro vai na URL; `/dashboard/resumo` usa a mesma leitura.  
**Extração (portal):** a partir da pág. 1 (mais novos), ordenado último→primeiro, teto `EXTRACT_LIMIT` (default **50**) — sem varredura/paginação exposta.

## `/db` — mesmos contratos, lidos do Postgres

`GET /db/<rota>` devolve o mesmo JSON de `GET /<rota>` (mesmos filtros, `fonte` e campos), sem ir ao portal. Vale para as listagens (`/orcamentos`, `/pedidos`, `/notas-fiscais`, `/faturas`, `/faturamento`, `/fluxo-previsto`, `/chamados`, `/notificacoes`, `/clientes`, `/logistica`, `/transportadoras`, `/produtos`, `/boletos`, `/faturamento/vendedores`) e para os detalhes (`/pedidos/:id`, `/orcamentos/:id[/historico]`, `/clientes/:id[/historico]`, `/logistica/:id`, `/transportadoras/:id`, `/produtos/:id`, `/notas-fiscais/:id[/xml]`, `/faturas/:id`). Agregados só-banco: `/faturamento/meses`, `/dashboard/funil` e `/dashboard/meses` (sem o teto de 50). `GET /db` lista as rotas. Headers extras: `X-Data-Source: postgres`, `X-Synced-At`.

Sistema → Dashboard em `/processos` lê `GET /db/dashboard/funil` (orçamentos, pedidos, NF, boletos, contas, quitadas, atrasados; sem datas = histórico inteiro). **Antes:** essa tela só mostrava o faturamento do mês; `/dashboard` somava listas cortadas em 50. **Rollback:** remover `/dashboard/funil` em `src/db-portal.js`, o bloco `#funil` de `processos.html` e o overlay de totais em `dashboard.html`.

- Código: [`src/db-portal.js`](src/db-portal.js). Funil vem das tabelas normalizadas; o resto, do JSON do portal em `portal_franqueado.recurso` ([`sql/schema-recurso.sql`](sql/schema-recurso.sql)).
- Não existem em `/db`: PDF de nota/boleto e relatórios `/faturamento/excel|pdf` (501). Filtros que só o portal aplica (cep, rastreio, ordem de compra) são ignorados.
- Removidas as rotas só-banco `/db/atrasados` (use `/db/faturas?status=Vencida`), `/db/vendedores`, `/db/pedido-itens` e `/db/faturamento-linhas`; `/db/health` fica. Antes, `/db/clientes` devolvia `{clientes:[{id,cnpj,nome,email…}]}`; agora tem o contrato de `/clientes`. `/db/orcamentos|pedidos|notas-fiscais|faturas` perderam `franquiaId/franquiaNome/syncedAt` e ganharam `pagesFetched`.
- Sincronização só do que falta: `node scripts/sync-faltantes.mjs --dry-run` e depois sem a flag (ver cabeçalho do script; antes rode `portal-api/scripts/sync-campinas-postgres.mjs --franquia=9 --delta`). Default `--concurrency=1` e ≥1,5 s entre chamadas ao portal (`PORTAL_MIN_INTERVAL_MS`). A listagem de orçamento/cliente/fatura/transportadora é lida uma vez; id fora da lista grava `{ausente:true}` sem abrir o detalhe. 404 também grava ausente e não repete o id. Progresso em `/var/lib/connect-max-api/sync-progress.json`. Cada linha do log leva `HH:MM:SS` de Brasília. **Antes:** concurrency 2–4, sem pausa, cada 404 podia varrer a listagem, e as marcas `… n/total` não tinham hora. **Rollback:** `git checkout scripts/sync-faltantes.mjs src/portal.js`.
- **Caminho inverso:** apagar `src/db-portal.js`, `scripts/sync-faltantes.mjs`, `sql/schema-recurso.sql`, o bloco `/db` em `src/index.js` e `DROP TABLE portal_franqueado.recurso`; os handlers antigos continuam em `src/db-dashboard.js` (`git checkout` do `index.js` restaura as rotas).

## `/vendas` — vendas com custo, valor final e margem (Fornetech)

Trello #18. Dados próprios no Postgres (`fornetech.venda`, criada sozinha no primeiro uso), uma linha por pedido da planilha "Vendas ConectMax Campinas". Código: [`src/vendas.js`](src/vendas.js). Rotas: `GET/POST /vendas`, `GET /vendas/resumo` (totais por mês e por vendedor), `GET/PATCH /vendas/:pedido`. Filtros do GET: `busca`, `vendedor`, `empresa`, `mes=aaaa-mm`, `de`, `ate`, `sem_custo=1`, `pagina`, `limite`. Campos: pedido, dataPedido, cliente, vendedor, oc, nf, empresa, produto, itens (`quantidade` + `descricao`), precoCusto, valorProdutos, frete, motoboy, correios, transportadora, brinde, valorNf, margemPct, `lucro` (valorNf − precoCusto, calculado) e `valorFrete` (frete da Logística, cruzado pelo nº do pedido em `portal_franqueado.recurso` tipo `logistica_detalhe`; `null` se o detalhe ainda não foi sincronizado). Código do cruzamento: [`src/frete-logistica.js`](src/frete-logistica.js). **Antes:** `GET /vendas` não trazia o frete da Logística; a tela buscava `/logistica/{id}` pedido a pedido. **Caminho inverso do frete:** apagar `src/frete-logistica.js`, o `valorFrete` em `src/vendas.js` / `src/index.js` / `src/pedido-custos.js` e voltar a tela a chamar `/logistica/{nº}`. As colunas Custo Total / LUCRO L. / MARGEM L. da planilha vieram `#REF!` e foram descartadas. Carga: `node scripts/importar-vendas.mjs "<csv>" [--ano 2026] [--dry-run]` (idempotente; repete atualiza). Permissões `vendas:ler` / `vendas:editar`. Histórico: `node scripts/importar-vendas-2025.mjs "<xlsx>" [--dry-run]` lê a aba `2025` do XLSX do card (nov/2024 a jan/2026; 333 vendas, parcelas repetidas do mesmo pedido unidas, não sobrescreve pedido existente; margem recalculada). **Custos em `/pedidos`:** `node scripts/importar-custos-vendas.mjs "<csv>" [--dry-run] [--sobrescrever]` copia custo, valor de produtos, frete (frete+motoboy+correios+transp.), brinde, valor da NF e margem da mesma planilha para `fornetech.pedido_custo`, que vira o `custos` de cada pedido; pedido que já tem custos (planilha de comissão) só recebe os campos vazios. Grava pela API (`API_URL`+`API_KEY`) ou direto no banco. **Caminho inverso:** apagar `src/vendas.js`, o bloco `/vendas` em `src/index.js` e `DROP TABLE fornetech.venda`.

## `/estoque` — estoque Fornetech

Dados próprios no Postgres (`fornetech.estoque_item` e `fornetech.estoque_movimento`, criados sozinhos no primeiro uso). Código: [`src/estoque.js`](src/estoque.js). Rotas: `GET/POST /estoque`, `GET /estoque/resumo`, `GET/PATCH /estoque/:id`, `GET/POST /estoque/:id/movimentos` (entrada, saída, ajuste; custo médio ponderado; saída acima do saldo dá 409). Carga inicial da planilha do Trello: `node scripts/importar-estoque.mjs "<csv>" [--dry-run]` (idempotente). **Caminho inverso:** apagar `src/estoque.js`, o bloco `/estoque` em `src/index.js` e `DROP SCHEMA fornetech CASCADE`.

## Contas, perfis e permissões

Cada pessoa tem conta (`POST /auth/login` → token Bearer de 12 h) e um **perfil** (persona) com uma lista de permissões (`orcamentos:ler`, `estoque:editar`, `usuarios:admin`…) e um **escopo**: `todos` (franquia inteira, inclusive as rotas ao vivo do portal) ou `proprio` (só as vendas do vendedor vinculado à conta, só pelas rotas `/db`, que filtram orçamentos, pedidos, faturas, notas, faturamento, clientes, logística e boletos por vendedor; id de outro vendedor responde 404). O admin cria e edita perfis e contas por `/admin/*`; mudar um perfil vale na hora, sem novo login. Perfis iniciais: admin (fixo), gerente, vendedor, financeiro, logistica, compras.

- Código: [`src/rbac.js`](src/rbac.js) (catálogo, perfis iniciais, permissão por rota), [`src/usuarios.js`](src/usuarios.js) (contas, login, admin), filtros de vendedor em [`src/db-portal.js`](src/db-portal.js).
- A `API_KEY` segue como acesso total de serviço (dashboard, deploy). O token é assinado com `AUTH_SECRET` (ou, se ausente, com a `API_KEY`).
- Primeira conta: `ADMIN_SENHA='…' node scripts/criar-admin.mjs "Nome" email` (cria o schema e os perfis iniciais). Contas de perfil `proprio` exigem `vendedor` (nome de `GET /admin/vendedores`) e dependem do funil sincronizado.
- **Caminho inverso:** remover `src/rbac.js`, `src/usuarios.js`, o bloco de auth em `src/index.js`, o `AsyncLocalStorage`/`dono()` em `src/db-portal.js` e `DROP TABLE fornetech.usuario, fornetech.perfil`.

## `/transacoes` — extrato bancário ligado aos pedidos

Cada lançamento do banco vira uma transação categorizada (Frete, Compra de produto, Receita de pedidos, Aluguel, Combustível…) e pode ser vinculada a um ou mais pedidos, com o valor de cada parte. Com isso `GET /transacoes/pedidos/:id` mostra o que entrou e saiu por pedido e a margem realizada, e `GET /transacoes/custos` separa custo fixo × variável por categoria e por mês (sócios, intercompany e câmbio ficam fora do resultado). Código: [`src/transacoes.js`](src/transacoes.js); tabelas `fornetech.transacao_bancaria`, `transacao_pedido`, `categoria_transacao`, `regra_categoria` (criadas no primeiro uso, com categorias e regras iniciais).

- Importar: `POST /transacoes/importar` (CSV do Inter ou lista JSON; reenviar não duplica) ou `DB_HOST=… DB_PASSWORD=… node scripts/importar-extratos.mjs 471395897 ../extratos/inter`.
- A categorização é por regra (trecho da descrição); o que não casa fica sem categoria (`GET /transacoes?sem_categoria=1`). Categoria definida à mão nunca é sobrescrita. Crie regras em `/transacoes/regras` e aplique com `POST /transacoes/recategorizar`.
- Permissões `transacoes:ler` e `transacoes:editar` (perfis gerente e financeiro; só escopo `todos`). Os perfis iniciais só são gravados na primeira criação do schema: em banco que já tem perfis, conceda as permissões novas em `PATCH /admin/perfis/:id`.
- **Caminho inverso:** apagar `src/transacoes.js`, o bloco `/transacoes` em `src/index.js` e `DROP TABLE fornetech.transacao_pedido, fornetech.transacao_bancaria, fornetech.regra_categoria, fornetech.categoria_transacao`.

## Local

```bash
cp .env.example .env   # preencher API_KEY + USER/PASS portal
npm install
npm start              # http://127.0.0.1:4182
```

## Deploy

```bash
HOST=77.216.233.161 SSHPASS='…' API_KEY='…' ./deploy/deploy-contabo.sh
```

Só código do backend, sem mexer em `.env`, nginx ou telas (faz backup e volta sozinho se o health falhar):

```bash
./deploy/atualizar-backend.sh   # pede a senha root
```

## Caminho inverso

- Host atual: `77.216.233.161` + A `connect-max-api` na zona `laerciogermano.com`. Antes (2026-12-15): wildcard `*` → `185.250.37.82` (offline). Rollback DNS: apagar esse A no hPanel
- Parar: `systemctl stop connect-max-api`
- Remover site: `rm /etc/nginx/sites-enabled/api-conectmax`; `certbot delete --cert-name connect-max-api.laerciogermano.com`; reload nginx
- Apagar código/env: `rm -rf /opt/connect-max-api /srv/connect-max-api`
- Antes (sem teto / multi-franquia no `/db`): sem `EXTRACT_LIMIT` e `franquiaId(q)` aceitava `?franquia_id=` — voltar ao commit anterior ou remover `src/franquia.js` + `capExtract`
- Lab anterior sem auth: [`../portal-api/README.md`](../portal-api/README.md)

**Logística:** `GET /logistica`, `/logistica/:id` e `/db/logistica…` mostram o `status` do Ped. Checklist (`src/logistica-status.js`; aguardando compra/chegada → Aguardando material, tudo chegou → Em separação, NF emitida → Faturado, enviado → Enviado, recebido → Entregue). O status do portal fica em `statusPortal`; pedido fora do checklist mantém o do portal (`statusFonte: portal`). Rastreio, valor do frete, e-mails, observação e anexos continuam vindo do portal. Cada pedido traz `itens[]` com `custo` (soma do `valorCusto` dos fornecedores), `custoUnitario`, `freteFornecedor`, e no pedido `custoProdutos`, `freteFornecedor`, `valorFrete`, `brinde`, `royalties` e `custoTotal` (`src/logistica-valores.js`). Planilha (`custos`) só com `vendas:ler`. A tela `/processos` rotula venda, custo de cada item e fretes. Pedido que só está no checklist (fora da lista da logística) busca `/db/pedidos/:id` para os mesmos valores. **Antes:** a lista só tinha `valor` (venda), sem custo por item. **`/db/logistica`:** se a réplica não tiver cartões `tipo=logistica`, a lista cai no portal ao vivo (o detalhe já estava no banco). **Caminho inverso:** apagar `src/logistica-valores.js` e as chamadas `comValoresNaLogistica`; tirar o `if (!rows.length) return listarLogistica(q)` em `listaLogistica`; apagar `src/logistica-status.js` e as chamadas `comStatusDoChecklist*` em `src/portal-gets.js` e `src/db-portal.js`.

**Sincronização contínua:** `node scripts/sync-loop.mjs [--intervalo=60] [--janela=7] [--completo-cada=N] [--uma-vez] [--so=normalizado|faltantes]`. Cada ciclo é incremental: lê o pedido mais recente no banco, volta `--janela` dias e busca no portal só de lá em diante (`sync-campinas-postgres.mjs --incremental`), depois completa o que falta (`sync-faltantes.mjs`). Exige a carga completa feita uma vez. Serviço: `deploy/sync-loop.service`.

**`/db/pedidos?numero=`:** o filtro por número passa a valer antes do teto `EXTRACT_LIMIT`. **Antes:** o teto cortava os 50 mais novos e o pedido antigo sumia (`total: 0`). **Rollback:** voltar o `if (q.numero)` para depois de `capExtract` em `listaPedidos` (`src/db-portal.js`).

**Royalties:** o portal não grava royalties no pedido. Os valores estão em Contas a pagar, categoria `ROYALTIES`. `GET /royalties` e `GET /royalties/:id` (e `GET /contas-a-pagar`) leem `page=contasapagar`. Permissão: `contas-a-pagar:ler` (admin, gerente, financeiro). Em 19/12/2026: 3 títulos quitados em 2025 (R$ 7.261,82 + R$ 2.246,72 + R$ 1.057,04); 2026 vazio. O campo `custos.royalties` do pedido continua só o que for gravado em `PUT /pedidos/:id/custos`. **Antes:** a API não lia contas a pagar. **Caminho inverso:** tirar `/contas-a-pagar*` e `/royalties*` de `ROTAS` em `src/portal-gets.js`, apagar `src/parse-contas-pagar.js` e a permissão `contas-a-pagar:ler`.

**Custos nos pedidos:** `GET /pedidos`, `/pedidos/:id`, `/db/pedidos` e `/db/pedidos/:id` trazem `custos` no pedido e em cada `itens[]` (planilha de vendas + comissão: custo, venda, fretes, NF, margem, lucro, comissão, `royalties`, `custoTotal`) e `venda` (linha completa de `fornetech.venda`), ou `null` se o pedido não está nas planilhas. Cada pedido também traz `valorFrete` da Logística (mesmo cruzamento de `/vendas`), independente de `vendas:ler`. `GET /pedidos/:id/custos` devolve `valorFrete` junto. Comissão prevalece nos números comuns. Só aparece para quem tem `vendas:ler` e escopo `todos`. `GET`/`PUT /pedidos/:id/custos` leem e gravam (`vendas:ler`/`vendas:editar`). Tabela `fornetech.pedido_custo`; cargas: `node scripts/importar-custos-vendas.mjs "<csv vendas>"` e `node scripts/importar-custos-comissao.mjs "<csv|xlsx comissão>"` (xlsx lê todas as abas; idempotente; API ou banco). Código: `src/pedido-custos.js`. **Antes:** o importador de comissão só lia CSV (data `22-jul.`, decimal com vírgula); o `.xlsx` mensal não entrava. **Caminho inverso:** voltar `scripts/importar-custos-comissao.mjs` ao formato só-CSV; para apagar custos, `DROP TABLE fornetech.pedido_custo`.

## `/transacoes` — tela e carga do extrato Inter

Tela **Transações** em [`/processos`](https://connect-max-api.laerciogermano.com/processos) (menu Financeiro): lê `GET /transacoes` (busca, categoria, sentido, sem categoria / sem pedido, datas, 100 por página), com entradas, saídas e saldo do período; o nº do pedido vinculado abre o pedido. Carga dos CSVs de `extratos/inter` (idempotente): `API_URL=… API_KEY=… node scripts/importar-extratos.mjs 471395897 ../extratos/inter` (ou direto no banco com `DB_HOST`/`DB_PASSWORD`). **Antes:** o extrato só existia em CSV. **Caminho inverso:** tirar o botão `data-t="transacoes"`, a seção `#transacoes`, o bloco `Transações` do script e `/transacoes` de `API_LIBERADAS` em `processos.html`; a tabela `fornetech.transacao_bancaria` continua.

## Capital, cartões, leads e kanban (Fornetech)

Módulos próprios no Postgres (schema `fornetech`, tabelas criadas no primeiro uso), cada um com tela em [`/processos`](https://connect-max-api.laerciogermano.com/processos). Rotas e permissões (`<recurso>:ler` / `:editar`) estão no cabeçalho de cada arquivo em `src/`.

| Módulo | Código | Telas | Para quê |
|---|---|---|---|
| `/capital` | [`src/capital.js`](src/capital.js) | Financeiro → Capital | Balanço mensal: ativos − passivos = capital; **capital resgatável** = Σ valor recuperável dos ativos − passivos (quanto sobra se a empresa parar). `recuperavel` de cada ativo é editável. |
| `/cartoes` | [`src/cartoes.js`](src/cartoes.js) | Financeiro → Cartões | Cartões, vencimento/limite por mês e lançamentos (pedido, produto, valor, conferido). Utilizado = soma dos lançamentos. |
| `/leads` | [`src/leads.js`](src/leads.js) | Comercial → Leads | Leads com **telefone, e-mail, LinkedIn ou combinação** (ao menos um). `POST /leads/importar` aceita `{csv}` ou `{leads:[]}`; repetir LinkedIn/telefone/e-mail não duplica, só completa o que faltava. Cada lead traz `contas[]` (conta LinkedIn conectada) e `podeMensagem`. Filtros: `tem=linkedin\|mensagem`, `conta=bruno-gmail\|bruno-hotmail\|marcello-abw`. Carga: `API_URL=… API_KEY=… node scripts/importar-leads-linkedin.mjs` (exportações em `~/Downloads/linkedin-exports` + TSV da Conect). **Antes:** só telefone ou e-mail. **Caminho inverso:** restaurar `src/leads.js` anterior; `DROP TABLE fornetech.lead_linkedin_conta`; `ALTER TABLE fornetech.lead DROP COLUMN linkedin`. |
| `/kanban` | [`src/kanban.js`](src/kanban.js) | Gestão → Kanban | Colunas configuráveis (nome, cor, limite de cards, “concluída”, ordem), cards com tags, responsável e prazo, arrastar para mover, filtros. |
| Dashboard | só tela | Sistema → Dashboard | Funil `GET /db/dashboard/funil` (contagens e valores de orçamentos, pedidos, NF, boletos, contas a receber, quitadas e atrasados, sem o teto de 50) + faturamento do mês e calendário. Sem datas, o funil cobre todo o histórico da réplica. **Antes:** só faturamento do mês. **Rollback:** tirar `#funil` / `funilLer` de `processos.html` e a rota `/dashboard/funil`. |
| `/fluxo-caixa` | [`src/fluxo-caixa.js`](src/fluxo-caixa.js) | Financeiro → Fluxo previsto | Fluxo de caixa previsto da planilha “Fluxo Previsto 2025” (593 lançamentos por dia e categoria, jan–dez/2025): saldo e acumulado por mês, dia a dia, por categoria e **previsto × real** (real = extrato do Inter em `/transacoes`, sem transferências entre contas e sócios). Não é o `/fluxo-previsto` do portal. Carga: `python3 scripts/xlsx-financeiro-para-json.py fluxo "<Fluxo Previsto 2025.xlsx>" fluxo.json` e `API_URL=… API_KEY=… node scripts/importar-financeiro.mjs fluxo.json`. JSON já gerado: [`../financeiro/dados-importacao/fluxo.json`](../financeiro/dados-importacao/fluxo.json). **Antes:** a rota não estava no ar e `fornetech.fluxo_lancamento` não existia. **Rollback dos dados:** `DELETE FROM fornetech.fluxo_lancamento`. **Rollback da API:** tirar `src/fluxo-caixa.js`, o bloco em `src/index.js` e `src/rbac.js`, as permissões em `src/usuarios.js` e a seção `#fluxoCx` de `processos.html`. |
| Dashboard financeiro | só tela | Financeiro → Dashboard financeiro | Junta `GET /transacoes/custos` (receitas, fixos, variáveis, entradas/saídas do banco por mês), `GET /db/dashboard/meses` (orçamentos, pedidos e faturamento por mês), `GET /db/dashboard/funil` (período e um recorte por ano), `GET /db/faturamento/meses`, o último balanço de capital e os cartões. O topo compara os anos (totais, Δ faturamento e o mesmo mês lado a lado); abaixo, cada ano tem os meses, o funil, faturamento, custos e capital. Passar o mouse no mês, no ano ou na barra abre o detalhe (quantidades e valores). Sem datas, cobre o histórico da réplica. **Antes:** uma faixa única de set/23 a dez/26, sem bloco por ano e sem tooltip. **Rollback:** restaurar `#dfTudo`, `#dfTudoQtd`, `#dfTudoTab`, `#dfFatGraf`, `#dfFatTab`, `#dfMeses`, `#dfCapGraf` e o `renderDf` anterior; tirar `#dfAnosGraf`, `#dfYoY`, `#dfPorAno`, `#dfTip` / `ligarDfTip`. |

Carga das planilhas do Trello: `python3 scripts/xlsx-financeiro-para-json.py capital|cartoes "<xlsx>" saida.json` (também `fluxo`) e depois `node scripts/importar-financeiro.mjs capital.json cartoes.json fluxo.json [--dry-run]` (banco direto ou `API_URL`+`API_KEY`; idempotente). Conferência com a planilha: o capital de nov/26 fecha em R$ 151.868,88 e os totais de ativos de set/out/nov batem. A planilha deduz R$ 20.000 de “atrasados que não vamos receber” só em set/26; aqui o valor entra como redução do **recuperável** dos pagamentos vencidos nos três meses (por isso o resgatável de out/nov é R$ 20 mil menor que o capital da planilha).
**Antes:** balanço e cartões só em planilha, leads só com telefone, sem kanban. **Caminho inverso:** apagar os cinco arquivos de `src/` (+ `fin-util.js`), os blocos em `src/index.js` e `src/rbac.js`, as seções e o bloco `Capital, Cartões…` de `processos.html`, e `DROP TABLE fornetech.fluxo_lancamento, fornetech.capital_item, cartao_lancamento, cartao_fatura, cartao, lead_linkedin_conta, lead, kanban_card, kanban_coluna`.

E-mail de prospecção (card “template e-mail”): [`fornetech/email-prospeccao`](../../fornetech/email-prospeccao/README.md).
