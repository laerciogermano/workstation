/**
 * GET /db/* — mesmos contratos dos GETs do portal (GET /x ≡ GET /db/x), lidos do Postgres.
 * Recurso com `payload.ausente` (404 no portal) responde 404, como se não existisse.
 *
 * Fonte dos dados:
 *   - tabelas normalizadas (orcamento, pedido, nota_fiscal, conta_receber, faturamento_linha,
 *     chamado, notificacao…) para as listagens do funil;
 *   - portal_franqueado.recurso (JSON do próprio portal) para clientes, logística, produtos,
 *     transportadoras, boletos e para todos os detalhes.
 * Corpo da resposta = o do portal (inclusive `fonte`). A origem vai nos headers
 * X-Data-Source / X-Synced-At, colocados pelo index.js.
 *
 * Filtros que só o portal sabe aplicar (cep, código de rastreio, ordem de compra…) são ignorados aqui.
 */
import { AsyncLocalStorage } from 'node:async_hooks';
import { query } from './db.js';
import { EXTRACT_LIMIT, capExtract } from './extract-limit.js';
import { lockedFranquiaId } from './franquia.js';
import { comStatusDoChecklist, comStatusDoChecklistDetalhe, contarPorStatus } from './logistica-status.js';
import { listarLogistica } from './portal-gets.js';
import { dbHealth, parseBrDate } from './db-dashboard.js';

const T = 'portal_franqueado';

/** Contas de escopo "proprio": nome do vendedor dono da requisição (null = vê a franquia toda). */
const contexto = new AsyncLocalStorage();
const dono = () => contexto.getStore()?.vendedorNome ?? null;
const PORTAL = 'portal franqueado · ';
const PERIODO_PADRAO = { data_inicial: '01/01/2025', data_final: '31/12/2026' };
const PERIODO_TODO = { data_inicial: '01/01/2020', data_final: '31/12/2035' };

function httpError(status, message) {
  return Object.assign(new Error(message), { status, expose: true });
}

/* ------------------------------------------------------------------ utils */

const dateRange = (q, padrao = PERIODO_PADRAO) => ({
  data_inicial: q.data_inicial || q.from || padrao.data_inicial,
  data_final: q.data_final || q.to || padrao.data_final,
});

function inRange(dateStr, range) {
  const d = parseBrDate(dateStr);
  const a = parseBrDate(range.data_inicial);
  const b = parseBrDate(range.data_final);
  if (!d || !a || !b) return true;
  return d >= a && d <= b;
}

function filterStatus(items, status) {
  if (!status) return items;
  const needle = String(status).trim().toLowerCase();
  return items.filter((x) => String(x.status || '').toLowerCase() === needle);
}

function porStatus(items, campo = 'status') {
  const out = {};
  for (const x of items) {
    const k = x[campo] || 'desconhecido';
    out[k] = (out[k] || 0) + 1;
  }
  return out;
}

function sumField(items, field = 'valor') {
  return Math.round(items.reduce((s, x) => s + (Number(x[field]) || 0), 0) * 100) / 100;
}

const brl = (n) =>
  n == null ? null : `R$ ${Number(n).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const num = (v) => (v == null ? null : Number(v));
const digits = (s) => String(s || '').replace(/\D/g, '');
const contem = (campo, busca) =>
  !busca || String(campo ?? '').toLowerCase().includes(String(busca).trim().toLowerCase());
const pagina = (q) => {
  const n = Math.floor(Number(q.pagina));
  return n > 0 ? n : 1;
};
const intId = (s) => {
  const n = Number(s);
  return Number.isSafeInteger(n) ? n : null;
};

async function vendedorNomePorPortalId(fid, idVendedor) {
  if (!idVendedor) return null;
  const { rows } = await query(
    `SELECT nome FROM ${T}.vendedor WHERE franquia_id=$1 AND portal_id=$2 LIMIT 1`,
    [fid, Number(idVendedor)],
  );
  return rows[0]?.nome ?? '\u0000sem-vendedor';
}

/** Nota é do vendedor se alguma fatura dela é de pedido dele, ou se ele a faturou. */
const NOTA_DO_DONO = `(
  n.id IN (SELECT c.nota_id FROM ${T}.conta_receber c JOIN ${T}.pedido p ON p.id=c.pedido_id
           WHERE c.franquia_id=n.franquia_id AND p.vendedor_nome=$2 AND c.nota_id IS NOT NULL)
  OR n.numero::text IN (SELECT l.nota FROM ${T}.faturamento_linha l
                        WHERE l.franquia_id=n.franquia_id AND l.vendedor_nome=$2))`;

/** Ids dos pedidos do vendedor da requisição; null quando a conta vê tudo. */
async function pedidosDoDono(fid) {
  const v = dono();
  if (!v) return null;
  const { rows } = await query(
    `SELECT id FROM ${T}.pedido WHERE franquia_id=$1 AND vendedor_nome=$2`,
    [fid, v],
  );
  return new Set(rows.map((r) => Number(r.id)));
}

const SQL_DONO = {
  pedido: `SELECT 1 FROM ${T}.pedido WHERE franquia_id=$1 AND id=$3 AND vendedor_nome=$2`,
  orcamento: `SELECT 1 FROM ${T}.orcamento WHERE franquia_id=$1 AND id=$3 AND vendedor_nome=$2`,
  nota: `SELECT 1 FROM ${T}.nota_fiscal n WHERE n.franquia_id=$1 AND n.id=$3 AND ${NOTA_DO_DONO}`,
  fatura: `SELECT 1 FROM ${T}.conta_receber c JOIN ${T}.pedido p ON p.id=c.pedido_id
           WHERE c.franquia_id=$1 AND c.id=$3 AND p.vendedor_nome=$2`,
};

/** Detalhe por id: conta de escopo próprio só abre registro dela (404 para não revelar que existe). */
async function assertDono(fid, tipo, id) {
  const v = dono();
  if (!v) return;
  let ok;
  if (tipo === 'cliente') {
    const c = await recurso(fid, 'cliente', id);
    ok = c?.vendedor === v;
  } else {
    ok = (await query(SQL_DONO[tipo], [fid, v, id])).rows.length > 0;
  }
  if (!ok) throw naoEncontrado();
}

async function recurso(fid, tipo, chave) {
  const { rows } = await query(
    `SELECT payload FROM ${T}.recurso WHERE franquia_id=$1 AND tipo=$2 AND chave=$3`,
    [fid, tipo, String(chave)],
  );
  return rows[0]?.payload ?? null;
}

async function recursos(fid, tipo) {
  const { rows } = await query(
    `SELECT chave, pagina, payload FROM ${T}.recurso
     WHERE franquia_id=$1 AND tipo=$2
     ORDER BY pagina NULLS LAST, ord NULLS LAST, chave`,
    [fid, tipo],
  );
  return rows;
}

const naoEncontrado = () => httpError(404, 'registro não encontrado nesta franquia');

/* -------------------------------------------------------------- listagens */

async function listaOrcamentos(fid, q) {
  const range = dateRange(q);
  const vend = dono() ?? (await vendedorNomePorPortalId(fid, q.id_vendedor));
  const { rows } = await query(
    `SELECT id, numero, data, status, cliente_nome, vendedor_nome, total, total_texto
     FROM ${T}.orcamento WHERE franquia_id=$1 ORDER BY id DESC`,
    [fid],
  );
  let items = rows.map((r) => ({
    id: Number(r.id),
    numero: r.numero,
    data: r.data,
    status: r.status,
    cliente: r.cliente_nome,
    vendedor: r.vendedor_nome,
    total: r.total,
    totalTexto: r.total_texto,
  }));
  items = items.filter((x) => inRange(x.data, range));
  if (vend) items = items.filter((x) => x.vendedor === vend);
  items = capExtract(filterStatus(filterStatus(items, q.status_portal), q.status));
  return {
    fonte: `${PORTAL}orcamentos`,
    dataInicial: range.data_inicial,
    dataFinal: range.data_final,
    pagesFetched: 1,
    total: items.length,
    totalValor: sumField(items, 'total'),
    porStatus: porStatus(items),
    orcamentos: items,
  };
}

/** Itens do pedido: JSON do portal (com fornecedores) se já sincronizado, senão as linhas normalizadas. */
async function itensDoPedido(fid, pedidoId) {
  const det = await recurso(fid, 'pedido_detalhe', pedidoId);
  if (Array.isArray(det?.itens)) return det.itens;
  const { rows } = await query(
    `SELECT id_produto, produto, ncm, quantidade, valor_unitario, lucro_percentual,
            valor_extra, total, total_unidade
     FROM ${T}.pedido_item WHERE franquia_id=$1 AND pedido_id=$2 ORDER BY seq`,
    [fid, pedidoId],
  );
  return rows.map((r) => ({
    idProduto: r.id_produto,
    produto: r.produto,
    ncm: r.ncm,
    quantidade: r.quantidade,
    valorUnitario: r.valor_unitario,
    lucroPercentual: r.lucro_percentual,
    valorExtra: r.valor_extra,
    total: r.total,
    totalUnidade: r.total_unidade,
    fornecedores: [],
  }));
}

async function listaPedidos(fid, q) {
  if (q.numero !== undefined && !/^\d+$/.test(q.numero)) {
    throw httpError(400, 'numero deve ser numérico');
  }
  const range = dateRange(q.numero ? { ...PERIODO_TODO, ...q } : q);
  const vend = dono() ?? (await vendedorNomePorPortalId(fid, q.id_vendedor));
  const { rows } = await query(
    `SELECT p.id, p.numero, p.data, p.orcamento_id, o.numero AS orcamento_numero, p.status,
            p.cliente_nome, p.vendedor_nome, p.total, p.total_texto, p.email, p.telefone, p.whatsapp
     FROM ${T}.pedido p
     LEFT JOIN ${T}.orcamento o ON o.franquia_id=p.franquia_id AND o.id=p.orcamento_id
     WHERE p.franquia_id=$1 ORDER BY p.id DESC`,
    [fid],
  );
  const contatos = new Map();
  let items = rows.map((r) => {
    contatos.set(Number(r.id), { email: r.email, telefone: r.telefone, whatsapp: r.whatsapp });
    return {
      id: Number(r.id),
      numero: Number(r.id),
      data: r.data,
      orcamento: r.orcamento_numero ?? null,
      orcamentoId: r.orcamento_id != null ? Number(r.orcamento_id) : null,
      status: r.status,
      cliente: r.cliente_nome,
      vendedor: r.vendedor_nome,
      total: r.total,
      totalTexto: r.total_texto,
    };
  });
  items = items.filter((x) => inRange(x.data, range));
  if (vend) items = items.filter((x) => x.vendedor === vend);
  if (q.numero) items = items.filter((p) => p.id === Number(q.numero));
  items = capExtract(filterStatus(filterStatus(items, q.status_portal), q.status));

  let itensMeta;
  if (q.itens !== '0' && q.itens !== 'false') {
    const out = [];
    for (const p of items) {
      const c = contatos.get(p.id) || {};
      const itens = await itensDoPedido(fid, p.id);
      out.push({
        ...p,
        email: c.email ?? null,
        telefone: c.telefone ?? null,
        whatsapp: c.whatsapp ?? null,
        itens,
        itensTotal: itens.length,
      });
    }
    items = out;
    itensMeta = { pedidosComItens: out.length, fetched: 0, cacheHits: out.length };
  }
  return {
    fonte: `${PORTAL}pedidos`,
    dataInicial: range.data_inicial,
    dataFinal: range.data_final,
    pagesFetched: 1,
    total: items.length,
    totalValor: sumField(items, 'total'),
    porStatus: porStatus(items),
    ...(itensMeta ? { itensMeta } : {}),
    pedidos: items,
  };
}

async function listaNotasFiscais(fid, q) {
  const range = dateRange(q);
  const { rows } = await query(
    `SELECT n.id, n.numero, n.status, n.tipo, n.cliente_nome, n.data, n.transportadora, n.total, n.total_texto, n.pdf, n.xml_url
     FROM ${T}.nota_fiscal n WHERE n.franquia_id=$1 AND ($2::text IS NULL OR ${NOTA_DO_DONO})
     ORDER BY n.id DESC`,
    [fid, dono()],
  );
  let items = rows.map((r) => ({
    id: Number(r.id),
    status: r.status,
    tipo: r.tipo,
    numero: r.numero,
    cliente: r.cliente_nome,
    data: r.data,
    transportadora: r.transportadora,
    total: r.total,
    totalTexto: r.total_texto,
    pdf: r.pdf || `/franqueado/ajax/notas_fiscais/pdf.php?id_nota=${r.id}`,
    xml: r.xml_url || `/franqueado/ajax/notas_fiscais/xml.php?id_nota=${r.id}`,
  }));
  items = items.filter((x) => inRange(x.data, range));
  if (q.tipo) items = items.filter((x) => String(x.tipo || '').toLowerCase() === q.tipo.toLowerCase());
  items = capExtract(filterStatus(filterStatus(items, q.status_portal), q.status));
  if (q.detalhes === '1' || q.detalhes === 'true') {
    items = await Promise.all(
      items.map(async (n) => {
        const detalhe = await recurso(fid, 'nota_detalhe', n.id);
        return detalhe
          ? { ...n, detalhe }
          : { ...n, detalhe: null, detalheErro: 'nota ainda não sincronizada no banco' };
      }),
    );
  }
  return {
    fonte: `${PORTAL}notas_fiscais`,
    dataInicial: range.data_inicial,
    dataFinal: range.data_final,
    pagesFetched: 1,
    total: items.length,
    totalValor: sumField(items, 'total'),
    porStatus: porStatus(items),
    notasFiscais: items,
  };
}

async function listaFaturas(fid, q) {
  if (q.pedido !== undefined && !/^\d+$/.test(q.pedido)) {
    throw httpError(400, 'pedido deve ser numérico');
  }
  const range = dateRange(q.pedido ? { ...PERIODO_TODO, ...q } : q);
  const { rows } = await query(
    `SELECT c.id, c.status, c.vencimento, c.titulo, c.fatura_n, c.nf_numero, c.nota_id, c.pedido_id,
            c.cliente_nome, c.cnpj, c.descricao, c.valor, c.valor_texto,
            COALESCE(c.email, p.email) AS email,
            COALESCE(c.telefone, p.telefone) AS telefone,
            COALESCE(c.whatsapp, p.whatsapp) AS whatsapp
     FROM ${T}.conta_receber c
     LEFT JOIN ${T}.pedido p ON p.id=c.pedido_id
     WHERE c.franquia_id=$1 AND ($2::text IS NULL OR p.vendedor_nome=$2) ORDER BY c.id DESC`,
    [fid, dono()],
  );
  const contato = new Map();
  let items = rows.map((r) => {
    contato.set(Number(r.id), { email: r.email, telefone: r.telefone, whatsapp: r.whatsapp });
    return {
      id: Number(r.id),
      status: r.status,
      vencimento: r.vencimento,
      titulo: r.titulo,
      faturaN: r.fatura_n,
      nfNumero: r.nf_numero,
      idNota: r.nota_id != null ? Number(r.nota_id) : null,
      pedido: r.pedido_id != null ? Number(r.pedido_id) : null,
      cliente: r.cliente_nome,
      cnpj: r.cnpj,
      descricao: r.descricao,
      valor: r.valor,
      valorTexto: r.valor_texto,
    };
  });
  items = items.filter((x) => inRange(x.vencimento, range));
  items = filterStatus(items, q.status);
  if (q.pedido) items = items.filter((f) => f.pedido === Number(q.pedido));
  items = capExtract(items);

  let contatos;
  if (q.contato === '1' || q.contato === 'true') {
    const pedidos = new Set(items.map((f) => f.pedido).filter((n) => Number.isFinite(Number(n)) && n != null));
    items = items.map((f) => {
      const c = contato.get(f.id) || {};
      return { ...f, email: c.email ?? null, telefone: c.telefone ?? null, whatsapp: c.whatsapp ?? null };
    });
    contatos = {
      pedidosUnicos: Math.min(pedidos.size, EXTRACT_LIMIT),
      fetched: 0,
      cacheHits: Math.min(pedidos.size, EXTRACT_LIMIT),
    };
  }
  return {
    fonte: `${PORTAL}contasareceber`,
    dataInicial: range.data_inicial,
    dataFinal: range.data_final,
    total: items.length,
    totalValor: sumField(items, 'valor'),
    porStatus: porStatus(items),
    ...(contatos ? { contatos } : {}),
    faturas: items,
  };
}

async function linhasDeFaturamento(fid, q) {
  const range = dateRange(q);
  const vend = dono() ?? (await vendedorNomePorPortalId(fid, q.id_vendedor));
  const { rows } = await query(
    `SELECT vendedor_nome, nota, pedido, data, total
     FROM ${T}.faturamento_linha WHERE franquia_id=$1 ORDER BY id`,
    [fid],
  );
  let detalhe = rows.map((r) => ({
    vendedor: r.vendedor_nome,
    nota: Number(r.nota),
    pedido: Number(r.pedido) || null,
    data: r.data,
    total: r.total,
    totalTexto: brl(r.total),
  }));
  detalhe = detalhe.filter((x) => inRange(x.data, range));
  if (vend) detalhe = detalhe.filter((x) => x.vendedor === vend);
  const soma = new Map();
  for (const d of detalhe) soma.set(d.vendedor, (soma.get(d.vendedor) || 0) + (d.total || 0));
  const porVendedor = [...soma].map(([vendedor, total]) => {
    const t = Math.round(total * 100) / 100;
    return { vendedor, total: t, totalTexto: brl(t) };
  });
  return { range, porVendedor, detalhe };
}

async function faturamento(fid, q) {
  const { range, porVendedor: pv, detalhe: det } = await linhasDeFaturamento(fid, q);
  const porVendedor = capExtract(pv);
  const detalhe = capExtract(det);
  return {
    fonte: `${PORTAL}faturamento`,
    dataInicial: range.data_inicial,
    dataFinal: range.data_final,
    totalVendedores: porVendedor.length,
    totalDetalhe: detalhe.length,
    totalValor: sumField(det, 'total'),
    porVendedor,
    detalhe,
  };
}

function mesAtual() {
  const [ano, mes] = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' })
    .format(new Date())
    .split('-');
  const fim = new Date(Date.UTC(Number(ano), Number(mes), 0)).getUTCDate();
  return { data_inicial: `01/${mes}/${ano}`, data_final: `${fim}/${mes}/${ano}` };
}

async function dashboardResumo(fid, q) {
  const mes = mesAtual();
  const qq = { ...q, data_inicial: q.data_inicial || q.from || mes.data_inicial, data_final: q.data_final || q.to || mes.data_final };
  const { range, porVendedor, detalhe } = await linhasDeFaturamento(fid, qq);
  const notas = {};
  for (const d of detalhe) notas[d.vendedor] = (notas[d.vendedor] || 0) + 1;
  const total = sumField(porVendedor, 'total');
  return {
    fonte: `${PORTAL}faturamento`,
    dataInicial: range.data_inicial,
    dataFinal: range.data_final,
    faturamento: total,
    somaDasNotas: sumField(detalhe, 'total'),
    totalNotas: detalhe.length,
    ranking: [...porVendedor]
      .sort((a, b) => (b.total || 0) - (a.total || 0))
      .map((v, i) => ({
        posicao: i + 1,
        vendedor: v.vendedor,
        faturamento: v.total,
        notas: notas[v.vendedor] || 0,
        participacao: total ? Math.round(((v.total || 0) / total) * 10000) / 100 : null,
      })),
  };
}

async function fluxoPrevisto(fid, q) {
  const data = q.data || q.mes || 'atual';
  const payload = await recurso(fid, 'fluxo', data);
  if (!payload) throw httpError(404, `fluxo previsto de ${data} ainda não sincronizado no banco`);
  return { fonte: `${PORTAL}fluxo_previsto`, ...payload };
}

async function chamados(fid, q) {
  const range = dateRange(q);
  const { rows } = await query(
    `SELECT payload FROM ${T}.chamado WHERE franquia_id=$1 ORDER BY id`,
    [fid],
  );
  let items = rows.map((r) => r.payload).filter((x) => inRange(x.criadoEm, range));
  items = filterStatus(items, q.status_portal || q.status);
  items = capExtract(items);
  return {
    fonte: `${PORTAL}chamados`,
    dataInicial: range.data_inicial,
    dataFinal: range.data_final,
    total: items.length,
    porStatus: porStatus(items),
    chamados: items,
  };
}

async function notificacoes(fid, q) {
  const range = dateRange(q);
  const { rows } = await query(
    `SELECT payload FROM ${T}.notificacao WHERE franquia_id=$1 ORDER BY id`,
    [fid],
  );
  const items = capExtract(rows.map((r) => r.payload).filter((x) => inRange(x.data, range)));
  return {
    fonte: `${PORTAL}notificacoes`,
    dataInicial: range.data_inicial,
    dataFinal: range.data_final,
    total: items.length,
    notificacoes: items,
  };
}

/* ------------------------------- listas guardadas em recurso (paginadas) */

/**
 * Pagina como o portal: sem filtro devolve a própria página gravada;
 * com filtro refaz as páginas com o tamanho observado na sincronização.
 */
function paginar(rows, q, filtro, filtrando) {
  const n = pagina(q);
  const porPagina = new Map();
  for (const r of rows) porPagina.set(r.pagina, (porPagina.get(r.pagina) || 0) + 1);
  const tamanho = Math.max(1, ...porPagina.values());
  if (!filtrando) {
    const itens = rows.filter((r) => (r.pagina ?? 1) === n).map((r) => r.payload);
    return {
      itens,
      totalPaginas: Math.max(1, ...rows.map((r) => r.pagina ?? 1)),
      totalRegistros: rows.length,
    };
  }
  const todos = rows.map((r) => r.payload).filter(filtro);
  return {
    itens: todos.slice((n - 1) * tamanho, n * tamanho),
    totalPaginas: Math.max(1, Math.ceil(todos.length / tamanho)),
    totalRegistros: todos.length,
  };
}

const algum = (q, chaves) => chaves.some((k) => q[k]);

async function listaClientes(fid, q) {
  const filtros = ['razao_social', 'nome_fantasia', 'cnpj_cpf', 'grupo', 'id_vendedor'];
  const filtro = (c) =>
    contem(c.razaoSocial, q.razao_social) &&
    contem(c.nomeFantasia, q.nome_fantasia) &&
    contem(c.grupo, q.grupo) &&
    (!q.cnpj_cpf || digits(c.cnpjCpf).includes(digits(q.cnpj_cpf))) &&
    (!dono() || c.vendedor === dono());
  const rows = await recursos(fid, 'cliente');
  const { itens, totalPaginas, totalRegistros } = paginar(
    rows, q, filtro, Boolean(dono()) || algum(q, filtros.slice(0, 4)),
  );
  return {
    fonte: `${PORTAL}clientes`,
    pagina: pagina(q),
    totalPaginas,
    totalRegistros,
    total: itens.length,
    clientes: itens,
  };
}

async function listaLogistica(fid, q) {
  const rows = await recursos(fid, 'logistica');
  // Sem cartões sincronizados o quadro da Fornetech vinha vazio (total 0) e a tela
  // perdia nota, valor e cliente. Enquanto a réplica não tiver `tipo=logistica`,
  // lê o portal ao vivo (mesmo contrato). Caminho inverso: apagar este if.
  if (!rows.length) return listarLogistica(q);
  const range = q.data_inicial || q.data_final ? dateRange(q, PERIODO_TODO) : null;
  const meus = await pedidosDoDono(fid);
  const pedidos = rows
    .map((r) => r.payload)
    .filter(
      (p) =>
        (!meus || meus.has(Number(p.pedido))) &&
        (!q.pedido || String(p.pedido) === String(q.pedido)) &&
        (!q.nota || String(p.nota) === String(q.nota)) &&
        contem(p.cliente, q.cliente) &&
        (!range || inRange(p.data, range)),
    );
  // Status vem do Ped. Checklist; o filtro `logistica` vale para esse status.
  await comStatusDoChecklist(pedidos);
  const filtrados = q.logistica
    ? pedidos.filter((p) => String(p.status || '').toLowerCase() === q.logistica.toLowerCase())
    : pedidos;
  const n = pagina(q);
  return {
    fonte: `${PORTAL}logistica`,
    pagina: n,
    totalPaginas: Math.max(1, Math.ceil(filtrados.length / EXTRACT_LIMIT)),
    totalRegistros: filtrados.length,
    porStatus: contarPorStatus(filtrados),
    pedidos: capExtract(filtrados.slice((n - 1) * EXTRACT_LIMIT)),
  };
}

async function listaTransportadoras(fid) {
  const rows = await recursos(fid, 'transportadora');
  const todas = rows.map((r) => r.payload);
  return {
    fonte: `${PORTAL}transportadoras`,
    total: todas.length,
    transportadoras: capExtract(todas),
  };
}

const temNcm = (p) => /[1-9]/.test(p.ncm || '');

async function listaProdutos(fid, q) {
  const rows = await recursos(fid, 'produto');
  const filtro = (p) =>
    contem(p.nome, q.nome) && (!q.codigo || String(p.codigo ?? '').toLowerCase().includes(q.codigo.toLowerCase()));
  const base = rows.filter((r) => filtro(r.payload));

  if (q.com_ncm !== undefined && q.com_ncm !== '') {
    if (!['0', '1', 'true', 'false'].includes(q.com_ncm)) throw httpError(400, 'com_ncm deve ser 1 ou 0');
    const comNcm = q.com_ncm === '1' || q.com_ncm === 'true';
    const ultimaPag = Math.max(1, ...rows.map((r) => r.pagina ?? 1));
    const inicio = pagina(q);
    const produtos = [];
    let p = inicio;
    while (produtos.length < 20 && p - inicio < 30 && p <= ultimaPag) {
      produtos.push(...base.filter((r) => (r.pagina ?? 1) === p && temNcm(r.payload) === comNcm).map((r) => r.payload));
      p += 1;
    }
    const ultima = p - 1;
    return {
      fonte: `${PORTAL}produtos`,
      comNcm,
      pagina: inicio,
      paginaFinal: ultima,
      proximaPagina: ultima < ultimaPag ? ultima + 1 : null,
      totalPaginas: ultimaPag,
      total: produtos.length,
      produtos,
    };
  }
  const { itens, totalPaginas, totalRegistros } = paginar(rows, q, filtro, algum(q, ['nome', 'codigo']));
  return {
    fonte: `${PORTAL}produtos`,
    pagina: pagina(q),
    totalPaginas,
    totalRegistros,
    total: itens.length,
    produtos: itens,
  };
}

async function listaBoletos(fid, q) {
  const range = q.data_inicial || q.data_final ? dateRange(q, PERIODO_TODO) : null;
  const meus = await pedidosDoDono(fid);
  const filtro = (b) =>
    (!meus || meus.has(Number(b.pedido))) &&
    contem(b.cliente, q.nome) &&
    (!q.cnpj_cpf || digits(b.cnpjCpf).includes(digits(q.cnpj_cpf))) &&
    (!q.id_pedido || String(b.pedido) === String(q.id_pedido)) &&
    (!q.nota || String(b.nota) === String(q.nota)) &&
    (!q.status || String(b.status || '').toLowerCase() === q.status.toLowerCase()) &&
    (!range || inRange(b.vencimento, range));
  const rows = await recursos(fid, 'boleto');
  const { itens, totalPaginas, totalRegistros } = paginar(
    rows, q, filtro,
    Boolean(meus) || algum(q, ['nome', 'cnpj_cpf', 'id_pedido', 'nota', 'status', 'data_inicial', 'data_final']),
  );
  return {
    fonte: `${PORTAL}boletos`,
    pagina: pagina(q),
    totalPaginas,
    totalRegistros,
    total: itens.length,
    boletos: itens,
  };
}

async function vendedoresDoFaturamento(fid) {
  const rows = await recursos(fid, 'faturamento_vendedor');
  const vendedores = rows.map((r) => r.payload);
  return { fonte: `${PORTAL}faturamento`, total: vendedores.length, vendedores };
}

/* ---------------------------------------------------------------- detalhes */

async function detalhe(fid, tipo, id, montar) {
  const payload = await recurso(fid, tipo, id);
  if (payload == null || payload.ausente) throw naoEncontrado();
  return montar(payload);
}

async function pedidoDetalhe(fid, id) {
  const guardado = await recurso(fid, 'pedido_detalhe', id);
  if (guardado && !guardado.ausente) return { fonte: `${PORTAL}pedidos_edicao`, cache: true, pedido: guardado };
  const { rows } = await query(
    `SELECT p.id, p.status, p.cliente_nome, p.cnpj, p.email, p.telefone, p.whatsapp,
            p.vendedor_nome, v.portal_id
     FROM ${T}.pedido p LEFT JOIN ${T}.vendedor v ON v.id=p.vendedor_id
     WHERE p.franquia_id=$1 AND p.id=$2`,
    [fid, id],
  );
  const r = rows[0];
  if (!r) throw httpError(403, 'pedido fora da franquia');
  const itens = await itensDoPedido(fid, id);
  return {
    fonte: `${PORTAL}pedidos_edicao`,
    cache: true,
    parcial: true,
    pedido: {
      id: Number(r.id),
      status: r.status,
      cliente: r.cliente_nome,
      cnpj: r.cnpj,
      email: r.email,
      telefone: r.telefone,
      whatsapp: r.whatsapp,
      vendedor: r.vendedor_nome,
      vendedorId: r.portal_id != null ? String(r.portal_id) : null,
      itens,
      itensTotal: itens.length,
    },
  };
}

async function notaXml(fid, id) {
  const { rows } = await query(
    `SELECT x.xml FROM ${T}.nota_fiscal_xml x
     JOIN ${T}.nota_fiscal n ON n.id=x.nota_id
     WHERE n.franquia_id=$1 AND x.nota_id=$2`,
    [fid, id],
  );
  if (!rows[0]?.xml) throw httpError(404, 'nota sem XML sincronizado no banco');
  return { contentType: 'application/xml', raw: rows[0].xml };
}

/* ------------------------------------------------------------------ rotas */

const ROTAS = [
  ['/health', (fid) => dbHealth()],
  ['/dashboard/resumo', dashboardResumo],

  ['/orcamentos', listaOrcamentos],
  ['/pedidos', listaPedidos],
  ['/notas-fiscais', listaNotasFiscais],
  ['/faturas', listaFaturas],
  ['/faturamento', faturamento],
  ['/faturamento/vendedores', (fid) => vendedoresDoFaturamento(fid)],
  ['/fluxo-previsto', fluxoPrevisto],
  ['/chamados', chamados],
  ['/notificacoes', notificacoes],
  ['/clientes', listaClientes],
  ['/logistica', listaLogistica],
  ['/transportadoras', (fid) => listaTransportadoras(fid)],
  ['/produtos', listaProdutos],
  ['/boletos', listaBoletos],

  ['/pedidos/:id', (fid, q, id) => pedidoDetalhe(fid, id)],
  ['/orcamentos/:id', (fid, q, id) =>
    detalhe(fid, 'orcamento_detalhe', id, (orcamento) => ({ fonte: `${PORTAL}orcamentos_edicao`, orcamento }))],
  ['/orcamentos/:id/historico', (fid, q, id) =>
    detalhe(fid, 'orcamento_historico', id, (historico) => ({
      fonte: `${PORTAL}orcamento_historico`,
      orcamentoId: id,
      historico,
    }))],
  ['/clientes/:id', (fid, q, id) =>
    detalhe(fid, 'cliente_detalhe', id, (cliente) => ({ fonte: `${PORTAL}clientes_edicao`, cliente }))],
  ['/clientes/:id/historico', (fid, q, id) =>
    detalhe(fid, 'cliente_historico', id, (tabelas) => ({
      fonte: `${PORTAL}clientes_historico`,
      clienteId: id,
      tabelas,
    }))],
  ['/logistica/:id', async (fid, q, id) =>
    comStatusDoChecklistDetalhe({ pedido: id, ...(await detalhe(fid, 'logistica_detalhe', id, (corpo) => corpo)) })],
  ['/transportadoras/:id', (fid, q, id) =>
    detalhe(fid, 'transportadora_detalhe', id, (transportadora) => ({
      fonte: `${PORTAL}transportadoras_edicao`,
      transportadora,
    }))],
  ['/produtos/:id', (fid, q, id) =>
    detalhe(fid, 'produto', id, (p) => ({
      fonte: `${PORTAL}produtos_edicao`,
      produto: { id, nome: String(p.nome ?? '').trim(), ncm: p.ncm || null },
    }))],
  ['/notas-fiscais/:id', (fid, q, id) =>
    detalhe(fid, 'nota_detalhe', id, (nota) => ({ fonte: `${PORTAL}notas_fiscais_edicao`, nota }))],
  ['/notas-fiscais/:id/xml', (fid, q, id) => notaXml(fid, id)],
  ['/faturas/:id', (fid, q, id) =>
    detalhe(fid, 'fatura_detalhe', id, (fatura) => ({ fonte: `${PORTAL}contasareceber_edicao`, fatura }))],
].map(([path, run]) => ({
  path,
  run,
  re: new RegExp(`^${path.replace(':id', '(\\d+)')}$`),
}));

/** Binários que o banco não guarda (PDF de nota/boleto, relatórios de faturamento). */
const SEM_ARQUIVO = [
  /^\/notas-fiscais\/\d+\/pdf$/,
  /^\/boletos\/\d+\/pdf$/,
  /^\/faturamento\/(excel|pdf)$/,
];

const DONO_DE = {
  pedidos: 'pedido',
  logistica: 'pedido',
  orcamentos: 'orcamento',
  'notas-fiscais': 'nota',
  faturas: 'fatura',
  clientes: 'cliente',
};

export const DB_GETS = ROTAS.map((r) => `GET /db${r.path}`);

/** @param {string} sub caminho depois de /db (ex.: /pedidos/17050) */
export async function handleDbGet(sub, q, principal = null) {
  const fid = lockedFranquiaId();
  const vendedorNome = principal?.escopo === 'proprio' ? principal.vendedorNome || '\u0000sem-vendedor' : null;
  for (const rota of ROTAS) {
    const m = sub.match(rota.re);
    if (m) {
      const id = m[1] ? intId(m[1]) : undefined;
      if (m[1] && id == null) throw httpError(400, 'id inválido');
      return contexto.run({ vendedorNome }, async () => {
        if (id != null) {
          const tipo = DONO_DE[rota.path.split('/')[1]];
          if (tipo) await assertDono(fid, tipo, id);
        }
        return rota.run(fid, q, id);
      });
    }
  }
  if (SEM_ARQUIVO.some((re) => re.test(sub))) {
    throw httpError(501, 'arquivo binário não é guardado no banco; use a rota sem /db');
  }
  return null;
}

/** Header X-Synced-At: última sincronização da franquia. */
export async function dbSyncedAt() {
  const { rows } = await query(`SELECT max(synced_at) AS t FROM ${T}.recurso WHERE franquia_id=$1`, [
    lockedFranquiaId(),
  ]);
  const base = await query(`SELECT synced_at FROM ${T}.franquia WHERE id=$1`, [lockedFranquiaId()]);
  const t = [rows[0]?.t, base.rows[0]?.synced_at].filter(Boolean).map((d) => new Date(d).getTime()).sort((a, b) => a - b).at(-1);
  return t ? new Date(t).toISOString() : null;
}
