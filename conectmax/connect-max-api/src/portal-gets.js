/**
 * GETs de clientes, orçamentos (detalhe), logística, transportadoras, produtos,
 * notas fiscais (detalhe/arquivos), contas a receber (detalhe) e contas a pagar
 * (inclui royalties da franquia).
 *
 * Só leitura. Nunca chamar daqui `ajax/*\/duplicar.php` (é link GET no portal, mas cria registro).
 */
import { assertCampinasPedido } from './db-dashboard.js';
import { EXTRACT_LIMIT, capExtract } from './extract-limit.js';
import { LOCKED_FRANQUIA_ID } from './franquia.js';
import { comStatusDoChecklist, comStatusDoChecklistDetalhe, contarPorStatus } from './logistica-status.js';
import { dataValueRows, maxCurrentPage, stripTags, tdHtmls } from './html-utils.js';
import { parsePedidoItensHtml } from './parse-pedido-itens.js';
import {
  ehRoyalties,
  parseCategoriasContasAPagar,
  parseContasAPagarHtml,
} from './parse-contas-pagar.js';
import { parseControls, stripInert } from './pedido-editar.js';
import { fetchAjax, fetchArquivo, fetchPageHtml } from './portal.js';

function httpError(status, message) {
  return Object.assign(new Error(message), { status, expose: true });
}

const texto = (html) => stripTags(html || '') || null;
const semComentarios = (html) => html.replace(/<!--[\s\S]*?-->/g, '');
const pick = (q, keys) =>
  Object.fromEntries(keys.filter((k) => q[k]).map((k) => [k, q[k]]));

/** Controles do formulário → objeto. Nome repetido vira array; select ganha `<nome>_label`. */
export function camposDoFormulario(html) {
  const limpo = stripInert(html);
  const form =
    [...limpo.matchAll(/<form\b[\s\S]*?<\/form>/gi)]
      .map((m) => m[0])
      .filter((f) => !/navbar-form/.test(f))
      // a tela pode ter forms de modal antes do principal (ex.: correção da NF)
      .sort((a, b) => b.length - a.length)[0] || '';
  const out = {};
  const add = (k, v) => {
    if (!(k in out)) out[k] = v;
    else if (Array.isArray(out[k])) out[k].push(v);
    else out[k] = [out[k], v];
  };
  for (const c of parseControls(form)) {
    if (/^(token_|files|file_upload|excluir)/.test(c.name)) continue;
    const nome = c.name.replace(/\[\]$/, '');
    add(nome, c.value);
    if (c.label !== undefined && c.value !== '') add(`${nome}_label`, c.label);
  }
  return out;
}

function tabelas(html) {
  const miolo = semComentarios(stripInert(html));
  return [...miolo.matchAll(/<table\b[\s\S]*?<\/table>/gi)]
    .map(([t]) => ({
      colunas: [...t.matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/gi)].map((m) => texto(m[1])),
      linhas: [...t.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)]
        .map((m) => tdHtmls(m[1]).map(texto))
        .filter((l) => l.length),
    }))
    .filter((t) => t.linhas.length);
}

function pagina(q) {
  const n = Math.floor(Number(q.pagina));
  return n > 0 ? n : 1;
}

function totalRegistros(html) {
  const m = html.match(/\(([\d.]+)\s*registro/i);
  return m ? Number(m[1].replace(/\./g, '')) : null;
}

/* ------------------------------------------------- isolamento por franquia */

const TTL_MS = 10 * 60 * 1000;
const donos = new Map();
const PERIODO_TODO = { data_inicial: '01/01/2020', data_final: '31/12/2035' };

/**
 * A tela de edição abre por id; a listagem é o que o portal escopa pela sessão.
 * Então um id só é servido depois de aparecer na listagem da franquia.
 */
async function assertNaListagem(page, id, query = {}) {
  let c = donos.get(page);
  if (!c || Date.now() - c.at > TTL_MS) {
    c = { at: Date.now(), ids: new Set(), proxima: 1, ultima: null };
    donos.set(page, c);
  }
  if (c.ids.has(id)) return;
  const ler = async (p) => {
    const { html } = await fetchPageHtml(page, { ...query, current_page: p });
    for (const r of dataValueRows(html)) c.ids.add(r.id);
    return html;
  };
  // Registro criado depois do cache aparece na primeira página.
  if (c.proxima > 1) await ler(1);
  while (!c.ids.has(id) && (c.ultima === null || c.proxima <= c.ultima)) {
    const html = await ler(c.proxima);
    c.ultima = Math.max(c.ultima ?? 1, maxCurrentPage(html));
    c.proxima++;
  }
  if (!c.ids.has(id)) throw httpError(404, 'registro não encontrado nesta franquia');
}

/** Sync: reusa a listagem já lida, sem varrer as páginas de novo. */
export function aquecerListagem(page, ids) {
  donos.set(page, {
    at: Date.now() + 24 * 60 * 60 * 1000,
    ids: new Set([...ids].map((id) => Number(id))),
    proxima: Number.MAX_SAFE_INTEGER,
    ultima: 0,
  });
}

/* ---------------------------------------------------------------- clientes */

async function listarClientes(q) {
  const filtros = pick(q, [
    'razao_social', 'nome_fantasia', 'cnpj_cpf', 'grupo', 'ordenar',
    'id_vendedor', 'data_inicial', 'data_final',
  ]);
  const { html } = await fetchPageHtml('clientes', { ...filtros, current_page: pagina(q) });
  const clientes = dataValueRows(semComentarios(html)).map(({ id, inner }) => {
    const td = tdHtmls(inner);
    const grupo = td[3]?.match(/<div[^>]*>([\s\S]*?)<\/div>/i);
    const pedido = td[7]?.match(/id_pedido=(\d+)[^>]*>[^<]*?\((\d{2}\/\d{2}\/\d{4})\)/);
    return {
      id,
      vendedor: texto(td[1]),
      franqueado: texto(td[2]),
      razaoSocial: texto(td[3]?.replace(/<div[\s\S]*?<\/div>/gi, '')),
      grupo: grupo ? texto(grupo[1])?.replace(/^Grupo:\s*/i, '') : null,
      nomeFantasia: td[4]?.match(/Nome fantasia:\s*([^<]*)/i)?.[1].trim() || null,
      cnpjCpf: texto(td[4]?.replace(/<div[\s\S]*?<\/div>/gi, '')),
      telefone: texto(td[5]),
      cidadeEstado: texto(td[6]),
      ultimoPedido: pedido ? { id: Number(pedido[1]), data: pedido[2] } : null,
    };
  });
  return {
    fonte: 'portal franqueado · clientes',
    pagina: pagina(q),
    totalPaginas: maxCurrentPage(html),
    totalRegistros: totalRegistros(html),
    total: clientes.length,
    clientes,
  };
}

async function detalharCliente(id) {
  await assertNaListagem('clientes', id);
  const { html } = await fetchPageHtml('clientes_edicao', { id_cliente: id });
  return {
    fonte: 'portal franqueado · clientes_edicao',
    cliente: { id, ...camposDoFormulario(html) },
  };
}

async function historicoCliente(id, q) {
  await assertNaListagem('clientes', id);
  const { html } = await fetchPageHtml('clientes_historico', {
    id_cliente: id,
    ...pick(q, ['data_inicial', 'data_final']),
  });
  const miolo = html.slice(html.indexOf('class="side-app"'));
  return {
    fonte: 'portal franqueado · clientes_historico',
    clienteId: id,
    tabelas: tabelas(miolo),
  };
}

/* -------------------------------------------------------------- orçamentos */

async function detalharOrcamento(id) {
  await assertNaListagem('orcamentos', id, PERIODO_TODO);
  const [{ html }, { body }] = await Promise.all([
    fetchPageHtml('orcamentos_edicao', { id_orcamento: id }),
    fetchAjax('/franqueado/ajax/orcamentos/produtos.php', { id_orcamento: id }, { method: 'POST' }),
  ]);
  const campos = camposDoFormulario(html);
  // Itens vêm do AJAX, no mesmo markup dos itens de pedido (sem NCM, com observação).
  const itensHtml = stripInert(body);
  const obs = parseControls(itensHtml).filter((c) => c.name === 'obs[]');
  const itens = parsePedidoItensHtml(itensHtml).map(
    ({ ncm, fornecedores, idProduto, ...item }, i) => ({
      idItem: idProduto,
      ...item,
      observacao: obs[i]?.value || null,
    }),
  );
  for (const k of [
    'produto', 'obs', 'id_produto', 'quantidade', 'valor', 'lucro', 'valor_extra',
    'produto_nome', 'legenda-arquivo',
  ]) delete campos[k];
  return {
    fonte: 'portal franqueado · orcamentos_edicao',
    orcamento: { id, ...campos, itens },
  };
}

async function historicoOrcamento(id) {
  await assertNaListagem('orcamentos', id, PERIODO_TODO);
  const { html } = await fetchPageHtml('orcamento_historico', { id_orcamento: id });
  const linhas = tabelas(html.slice(html.indexOf('class="side-app"'))).flatMap((t) => t.linhas);
  return {
    fonte: 'portal franqueado · orcamento_historico',
    orcamentoId: id,
    historico: linhas.map(([nome, data]) => ({ nome: nome ?? null, data: data ?? null })),
  };
}

/* --------------------------------------------------------------- logística */

export async function listarLogistica(q) {
  const filtros = pick(q, [
    'nota', 'cliente', 'ordemdecompra', 'valor', 'pedido', 'cep',
    'codigo_rastreio', 'id_vendedor', 'data_inicial', 'data_final',
  ]);
  const { html } = await fetchPageHtml('logistica', filtros);
  const miolo = semComentarios(stripInert(html));
  const inicios = [
    ...miolo.matchAll(/<div[^>]*\bpedido"[^>]*\bid_pedido="(\d+)"[^>]*\bid_nota="(\d*)"[^>]*>/g),
  ];
  const pedidos = inicios.map((m, i) => {
    const card = miolo.slice(m.index, inicios[i + 1]?.index);
    const status = card.match(/<div logistica="([^"]+)" class="status[^"]*\bd-block\b/);
    const info = [...card.matchAll(/<div style="(?:margin-top:6px;)?font-size:12px;">([\s\S]*?)<\/div>/g)]
      .map((x) => texto(x[1]));
    const valor = card.match(/R\$\s*(-?[\d.]+,\d{2})/);
    return {
      pedido: Number(m[1]),
      nota: m[2] ? Number(m[2]) : null,
      status: status ? status[1] : null,
      data: info.find((t) => /^\d{2}\/\d{2}\/\d{4}$/.test(t || '')) ?? null,
      cliente: info.find((t) => t && !/^\d{2}\/\d{2}\/\d{4}$/.test(t)) ?? null,
      valor: valor ? Number(valor[1].replace(/\./g, '').replace(',', '.')) : null,
    };
  });
  // Status vem do Ped. Checklist; o filtro `logistica` vale para esse status, não para o do portal.
  await comStatusDoChecklist(pedidos);
  const filtrados = q.logistica
    ? pedidos.filter((p) => String(p.status || '').toLowerCase() === q.logistica.toLowerCase())
    : pedidos;
  const porStatus = contarPorStatus(filtrados);
  const n = pagina(q);
  return {
    fonte: 'portal franqueado + postgres · logistica (status do checklist)',
    pagina: n,
    totalPaginas: Math.max(1, Math.ceil(filtrados.length / EXTRACT_LIMIT)),
    totalRegistros: filtrados.length,
    porStatus,
    pedidos: capExtract(filtrados.slice((n - 1) * EXTRACT_LIMIT)),
  };
}

async function arquivosDaGaleria(modalHtml) {
  const box = modalHtml.match(/<div\b[^>]*\bbox-arquivos\b[^>]*>/i);
  if (!box) return [];
  const attrs = Object.fromEntries(
    [...box[0].matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]),
  );
  const { body } = await fetchAjax('/franqueado/ajax/gerar_galeria.php', attrs, { method: 'POST' });
  const idGaleria = body.match(/id_galeria\s*=\s*["'](\d+)/)?.[1];
  if (!idGaleria) return [];
  const res = await fetchAjax('/painel/ajax/galeria.php', { id_galeria: idGaleria }, { method: 'POST' });
  const urls = [...res.body.matchAll(/(?:href|src)=["']([^"']*uploads\/[^"']+)["']/gi)].map(
    (m) => m[1].match(/uploads\/[^"'&?]+/)[0],
  );
  return [...new Set(urls)].map((p) => ({
    nome: p.split('/').at(-1),
    url: `https://franqueado.conectmax.com/${p}`,
  }));
}

async function detalharLogistica(id) {
  await assertCampinasPedido(id);
  const modal = async (nome) => {
    const { body } = await fetchAjax(
      `/franqueado/ajax/logistica/${nome}.php`,
      { id_pedido: id },
      { method: 'POST' },
    );
    if (!body.includes('modal-logistica')) throw new Error(`resposta inesperada de logistica/${nome}.php`);
    return body;
  };
  const [rastreio, frete, emails, observacao, anexos, historico] = await Promise.all(
    ['rastreio', 'frete', 'emails', 'observacao', 'anexos', 'historico'].map(modal),
  );
  const r = camposDoFormulario(rastreio);
  const e = camposDoFormulario(emails);
  return comStatusDoChecklistDetalhe({
    fonte: 'portal franqueado + postgres · logistica (status do checklist)',
    pedido: id,
    rastreio: { codigo: r.codigo_rastreio || null, link: r.rastreio || null },
    valorFrete: camposDoFormulario(frete).frete || null,
    emails: [e.email, e.email2, e.email3].filter(Boolean),
    observacao: camposDoFormulario(observacao).logistica_observacao || null,
    anexos: await arquivosDaGaleria(anexos),
    historicoEmails: [...historico.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)]
      .map((m) => [...m[1].matchAll(/<t([hd])\b[^>]*>([\s\S]*?)<\/t\1>/gi)].map((c) => texto(c[2])))
      .filter((c) => c.length === 3 && c[0] !== 'Logística')
      .map(([logistica, data, status]) => ({ logistica, data, status })),
  });
}

/* --------------------------------------------- transportadoras e produtos */

async function listarTransportadoras() {
  const { html } = await fetchPageHtml('transportadoras');
  const transportadoras = dataValueRows(semComentarios(html)).map(({ id, inner }) => {
    const td = tdHtmls(inner);
    return {
      id,
      nome: texto(td[2]),
      cnpjCpf: texto(td[3]),
      telefone: texto(td[4]),
      cidadeEstado: texto(td[5]),
    };
  });
  return {
    fonte: 'portal franqueado · transportadoras',
    total: transportadoras.length,
    transportadoras: capExtract(transportadoras),
  };
}

async function detalharTransportadora(id) {
  await assertNaListagem('transportadoras', id);
  const { html } = await fetchPageHtml('transportadoras_edicao', { id_transportadora: id });
  return {
    fonte: 'portal franqueado · transportadoras_edicao',
    transportadora: { id, ...camposDoFormulario(html) },
  };
}

async function paginaDeProdutos(q, n) {
  const { html } = await fetchPageHtml('produtos', {
    ...pick(q, ['nome', 'codigo']),
    current_page: n,
  });
  const produtos = dataValueRows(semComentarios(html)).map(({ id, inner }) => {
    const td = tdHtmls(inner);
    return { id, codigo: texto(td[2]), nome: texto(td[3]), ncm: texto(td[4]) };
  });
  return { html, produtos };
}

const temNcm = (p) => /[1-9]/.test(p.ncm || '');

/** O portal não filtra por NCM: varre páginas a partir de `pagina` até juntar resultados. */
async function listarProdutosPorNcm(q, comNcm) {
  const MAX_PAGINAS = 30;
  const LOTE = 5;
  const inicio = pagina(q);
  const produtos = [];
  let ultima = inicio;
  let totalPaginas = null;
  let p = inicio;
  while (produtos.length < 20 && p - inicio < MAX_PAGINAS && (totalPaginas === null || p <= totalPaginas)) {
    const tam = totalPaginas === null ? 1 : Math.min(LOTE, totalPaginas - p + 1, MAX_PAGINAS - (p - inicio));
    const lote = await Promise.all(Array.from({ length: tam }, (_, i) => paginaDeProdutos(q, p + i)));
    if (totalPaginas === null) totalPaginas = Math.max(1, maxCurrentPage(lote[0].html));
    for (const r of lote) produtos.push(...r.produtos.filter((x) => temNcm(x) === comNcm));
    p += tam;
    ultima = p - 1;
  }
  return {
    fonte: 'portal franqueado · produtos',
    comNcm,
    pagina: inicio,
    paginaFinal: ultima,
    proximaPagina: ultima < totalPaginas ? ultima + 1 : null,
    totalPaginas,
    total: produtos.length,
    produtos,
  };
}

async function listarProdutos(q) {
  if (q.com_ncm !== undefined && q.com_ncm !== '') {
    if (!['0', '1', 'true', 'false'].includes(q.com_ncm)) throw httpError(400, 'com_ncm deve ser 1 ou 0');
    return listarProdutosPorNcm(q, q.com_ncm === '1' || q.com_ncm === 'true');
  }
  const { html, produtos } = await paginaDeProdutos(q, pagina(q));
  return {
    fonte: 'portal franqueado · produtos',
    pagina: pagina(q),
    totalPaginas: maxCurrentPage(html),
    totalRegistros: totalRegistros(html),
    total: produtos.length,
    produtos,
  };
}

async function detalharProduto(id) {
  const { html } = await fetchPageHtml('produtos_edicao', { id_produto: id, action: 'ver' });
  const campos = camposDoFormulario(html);
  if (Number(campos.id_produto) !== id || !campos.nome) throw httpError(404, 'produto não encontrado');
  return {
    fonte: 'portal franqueado · produtos_edicao',
    produto: { id, nome: campos.nome.trim(), ncm: campos.ncm || null },
  };
}

/* ----------------------------------- notas fiscais e contas a receber */

async function camposDaNota(id) {
  return (await telaDaNota(id)).campos;
}

async function telaDaNota(id) {
  const { html } = await fetchPageHtml('notas_fiscais_edicao', { id_nota: id });
  const campos = camposDoFormulario(html);
  if (Number(campos.id_nota) !== id) throw httpError(404, 'nota não encontrada');
  // O form da nota repete o hidden id_franqueado: todos precisam ser da franquia.
  const franquias = [].concat(campos.id_franqueado ?? []);
  if (!franquias.length || franquias.some((v) => Number(v) !== LOCKED_FRANQUIA_ID)) {
    throw httpError(403, 'nota fora da franquia permitida');
  }
  return { html, campos };
}

const numeroBr = (v) => {
  const n = Number(String(v ?? '').replace(/\./g, '').replace(',', '.'));
  return v === '' || v == null || !Number.isFinite(n) ? null : n;
};

/** Ids que a tela empilha em `ids_produtos` / `ids_faturas` para carregar por AJAX. */
function idsDaTela(html, lista) {
  const re = new RegExp(`${lista}\\[${lista}\\.length\\]\\s*=\\s*(\\d+)`, 'g');
  return [...semComentarios(html).matchAll(re)].map((m) => Number(m[1]));
}

async function linhaDaNota(arquivo, params, marcador) {
  const { body } = await fetchAjax(`/franqueado/ajax/notas_fiscais/${arquivo}.php`, params, { method: 'POST' });
  if (!body.includes(marcador)) throw new Error(`resposta inesperada de notas_fiscais/${arquivo}.php`);
  return parseControls(semComentarios(body).replace(/<script\b[\s\S]*?<\/script>/gi, ''));
}

async function produtoDaNota(idLinha) {
  // Só com id_produto_nota: é a chamada que a tela faz para exibir uma linha já gravada.
  const controles = await linhaDaNota('produto', { id_produto_nota: idLinha, decimal: 2 }, 'produto_nome[]');
  const c = Object.fromEntries(controles.map((x) => [x.name.replace(/\[\]$/, ''), x]));
  const v = (k) => c[`produto_${k}`]?.value?.trim() || null;
  const n = (k) => numeroBr(c[`produto_${k}`]?.value);
  return {
    id: idLinha,
    codigo: v('id_produto'),
    nome: v('nome'),
    numeroItem: v('numero'),
    ordemDeCompra: v('ordemdecompra'),
    cfop: v('cfop'),
    cfopDescricao: c.produto_cfop?.value ? c.produto_cfop.label || null : null,
    ncm: v('ncm'),
    cest: v('cest'),
    valor: n('valor'),
    desconto: n('desconto'),
    quantidade: n('quantidade'),
    frete: n('frete'),
    valorTributacao: n('valor_tributacao'),
    valorAproximadoTributos: n('valor_aproximado_tributos'),
    icms: { base: n('icms_base'), aliquota: n('icms_aliquota'), valor: n('icms_valor') },
  };
}

async function parcelaDaNota(idFatura) {
  const controles = await linhaDaNota('fatura', { id_fatura: idFatura }, 'fatura_vencimento[]');
  const v = (k) => controles.find((x) => x.name === `${k}[]`)?.value;
  return { id: idFatura, vencimento: v('fatura_vencimento') || null, valor: numeroBr(v('fatura_valor')) };
}

export async function notaCompleta(id) {
  const { html, campos } = await telaDaNota(id);
  const [produtos, parcelas] = await Promise.all([
    Promise.all(idsDaTela(html, 'ids_produtos').map(produtoDaNota)),
    Promise.all(idsDaTela(html, 'ids_faturas').map(parcelaDaNota)),
  ]);
  return { id, ...campos, produtos, parcelas };
}

async function detalharNota(id) {
  return {
    fonte: 'portal franqueado · notas_fiscais_edicao',
    nota: await notaCompleta(id),
  };
}

async function arquivoDaNota(id, tipo) {
  await camposDaNota(id);
  const arquivo = await fetchArquivo(`/franqueado/ajax/notas_fiscais/${tipo}.php`, { id_nota: id });
  // O PHP do portal emite linhas em branco antes do arquivo.
  const inicio = arquivo.body.indexOf(tipo === 'pdf' ? '%PDF-' : '<');
  const raw = arquivo.body.subarray(Math.max(inicio, 0));
  const valido =
    inicio >= 0 &&
    inicio < 512 &&
    (tipo === 'pdf' || /^<(\?xml|nfeProc|NFe)/i.test(raw.subarray(0, 40).toString('latin1')));
  if (!valido) throw httpError(404, `nota sem ${tipo.toUpperCase()} disponível no portal`);
  return { contentType: tipo === 'pdf' ? 'application/pdf' : 'application/xml', raw };
}

async function detalharFatura(id) {
  await assertNaListagem('contasareceber', id, PERIODO_TODO);
  const { html } = await fetchPageHtml('contasareceber_edicao', { id_conta: id });
  return {
    fonte: 'portal franqueado · contasareceber_edicao',
    fatura: { id, ...camposDoFormulario(html) },
  };
}

/* ----------------------------------------------------------------- boletos */

// Só estes filtros vão ao portal: lá, `?page=boletos&excluir[]=ID` é um GET que apaga.
async function listarBoletos(q) {
  const filtros = pick(q, [
    'nome', 'cnpj_cpf', 'id_pedido', 'nota', 'valor', 'status', 'data_inicial', 'data_final',
  ]);
  const { html } = await fetchPageHtml('boletos', { ...filtros, current_page: pagina(q) });
  const boletos = dataValueRows(semComentarios(html)).map(({ id, inner }) => {
    const td = tdHtmls(inner);
    const status = inner.match(/<div[^>]*class="status[^"]*\bd-block\b[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
    const cliente = texto(td[3]) || '';
    const origem = texto(td[5]) || '';
    const num = (re, s) => {
      const m = (s || '').match(re);
      return m ? Number(m[1]) : null;
    };
    const valor = texto(td[4])?.match(/-?[\d.]+,\d{2}/);
    return {
      id,
      status: status ? texto(status[1]) : null,
      vencimento: texto(td[1])?.match(/\d{2}\/\d{2}\/\d{4}/)?.[0] ?? null,
      cliente: cliente.match(/Cliente:\s*(.*?)\s*CNPJ\/CPF:/)?.[1] || null,
      cnpjCpf: cliente.match(/CNPJ\/CPF:\s*([\d./-]+)/)?.[1] ?? null,
      valor: valor ? numeroBr(valor[0]) : null,
      fatura: num(/Fatura\s+(\d+)/, origem),
      nota: num(/Nota:\s*(\d+)/, origem),
      idNota: num(/id_nota=(\d+)/, td[5]),
      pedido: num(/Pedido:\s*(\d+)/, origem),
      pdf: /boleto\.php\?id_boleto=/.test(inner) ? `/boletos/${id}/pdf` : null,
    };
  });
  return {
    fonte: 'portal franqueado · boletos',
    pagina: pagina(q),
    totalPaginas: maxCurrentPage(html),
    totalRegistros: totalRegistros(html),
    total: boletos.length,
    boletos,
  };
}

async function arquivoDoBoleto(id) {
  // O portal não valida o dono em boleto.php.
  await assertNaListagem('boletos', id);
  const arquivo = await fetchArquivo('/franqueado/ajax/boletos/boleto.php', { id_boleto: id });
  const inicio = arquivo.body.indexOf('%PDF-');
  if (inicio < 0 || inicio >= 512) throw httpError(404, 'boleto sem PDF disponível no portal');
  return { contentType: 'application/pdf', raw: arquivo.body.subarray(inicio) };
}

/* ------------------------------------------------------------- faturamento */

async function vendedoresDoFaturamento() {
  const { html } = await fetchPageHtml('faturamento');
  const select = semComentarios(html).match(/<select\b[^>]*name="id_vendedor"[\s\S]*?<\/select>/i);
  if (!select) throw new Error('select id_vendedor não encontrado em page=faturamento');
  return [...select[0].matchAll(/<option\b[^>]*value="(\d+)"[^>]*>([^<]*)/gi)].map((m) => ({
    id: Number(m[1]),
    nome: texto(m[2]),
  }));
}

async function listarVendedoresDoFaturamento() {
  const vendedores = await vendedoresDoFaturamento();
  return {
    fonte: 'portal franqueado · faturamento',
    total: vendedores.length,
    vendedores,
  };
}

async function relatorioDeFaturamento(q, tipo) {
  const query = {
    page: 'faturamento',
    data_inicial: q.data_inicial || q.from || '01/01/2025',
    data_final: q.data_final || q.to || '31/12/2026',
  };
  for (const k of ['data_inicial', 'data_final']) {
    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(query[k])) throw httpError(400, `${k} deve ser dd/mm/aaaa`);
  }
  if (q.id_vendedor) {
    const vendedores = await vendedoresDoFaturamento();
    if (!vendedores.some((v) => String(v.id) === q.id_vendedor)) {
      throw httpError(400, 'id_vendedor não é um vendedor desta franquia (ver /faturamento/vendedores)');
    }
    query.id_vendedor = q.id_vendedor;
  }
  // O relatório só responde com id_franqueado na URL; sempre o da franquia travada.
  const arquivo = await fetchArquivo(`/franqueado/ajax/faturamento/relatorio_${tipo}.php`, {
    id_franqueado: LOCKED_FRANQUIA_ID,
    ...query,
  });
  const inicio = arquivo.body.indexOf(tipo === 'pdf' ? '%PDF-' : '<');
  const raw = arquivo.body.subarray(Math.max(inicio, 0));
  const valido =
    inicio >= 0 &&
    inicio < 512 &&
    (tipo === 'pdf' || /<table/i.test(raw.toString('latin1')));
  if (!valido) throw new Error(`resposta inesperada de faturamento/relatorio_${tipo}.php`);
  return {
    contentType: tipo === 'pdf' ? 'application/pdf' : 'application/vnd.ms-excel; charset=iso-8859-1',
    raw,
  };
}

/* --------------------------------------------------------- contas a pagar */

function datasContasAPagar(q) {
  const data_inicial = q.data_inicial || q.from || '01/01/2025';
  const data_final = q.data_final || q.to || '31/12/2026';
  for (const [k, v] of [['data_inicial', data_inicial], ['data_final', data_final]]) {
    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(v)) throw httpError(400, `${k} deve ser dd/mm/aaaa`);
  }
  return { data_inicial, data_final };
}

async function categoriasDasContasAPagar() {
  const { html } = await fetchPageHtml('contasapagar', PERIODO_TODO);
  return parseCategoriasContasAPagar(html);
}

async function idCategoriaRoyalties() {
  const cats = await categoriasDasContasAPagar();
  const roy = cats.find((c) => ehRoyalties(c));
  if (!roy) throw httpError(404, 'categoria ROYALTIES não encontrada no portal');
  return roy.id;
}

/**
 * Lista contas a pagar. Só estes filtros vão ao portal: `excluir[]` apaga registro.
 * Percorre as páginas até o teto EXTRACT_LIMIT.
 */
async function listarContasAPagar(q, { soRoyalties = false } = {}) {
  const range = datasContasAPagar(q);
  const filtros = {
    ...range,
    ...pick(q, ['status', 'valor', 'titulo']),
  };
  if (soRoyalties) filtros.id_categoria = String(await idCategoriaRoyalties());
  else if (q.id_categoria) filtros.id_categoria = q.id_categoria;
  else if (q.categoria) {
    const cats = await categoriasDasContasAPagar();
    const hit = cats.find((c) => c.nome.toLowerCase() === String(q.categoria).trim().toLowerCase());
    if (!hit) throw httpError(400, 'categoria não encontrada no portal');
    filtros.id_categoria = String(hit.id);
  }

  const contas = [];
  let paginaAtual = 1;
  let totalPaginas = 1;
  let totalRegistrosPortal = null;
  do {
    const { html } = await fetchPageHtml('contasapagar', { ...filtros, current_page: paginaAtual });
    if (paginaAtual === 1) {
      totalPaginas = Math.max(1, maxCurrentPage(html));
      totalRegistrosPortal = totalRegistros(html);
    }
    contas.push(...parseContasAPagarHtml(html));
    paginaAtual++;
  } while (paginaAtual <= totalPaginas && contas.length < EXTRACT_LIMIT);

  const items = capExtract(contas);
  return {
    fonte: soRoyalties
      ? 'portal franqueado · contasapagar · ROYALTIES'
      : 'portal franqueado · contasapagar',
    dataInicial: range.data_inicial,
    dataFinal: range.data_final,
    totalPaginas,
    totalRegistros: totalRegistrosPortal,
    total: items.length,
    totalValor: Math.round(items.reduce((s, c) => s + (c.valor ?? 0), 0) * 100) / 100,
    contas: items,
  };
}

async function detalharContaAPagar(id, { soRoyalties = false } = {}) {
  await assertNaListagem('contasapagar', id, PERIODO_TODO);
  const { html } = await fetchPageHtml('contasapagar_edicao', { id_conta: id });
  const campos = camposDoFormulario(html);
  if (Number(campos.id_conta) !== id) throw httpError(404, 'conta a pagar não encontrada');
  // status da lista é o visível; o rádio do formulário pode vir o primeiro da lista
  let linha = null;
  let p = 1;
  let ultima = 1;
  while (!linha && p <= ultima && p <= 30) {
    const { html: h } = await fetchPageHtml('contasapagar', { ...PERIODO_TODO, current_page: p });
    linha = parseContasAPagarHtml(h).find((c) => c.id === id) || null;
    ultima = Math.max(ultima, maxCurrentPage(h));
    p++;
  }
  if (soRoyalties && !ehRoyalties(linha) && !ehRoyalties({ nome: campos.id_categoria_label })) {
    throw httpError(404, 'conta não é royalties');
  }
  return {
    fonte: 'portal franqueado · contasapagar_edicao',
    conta: {
      id,
      status: linha?.status ?? null,
      vencimento: linha?.vencimento ?? campos.data_vencimento ?? null,
      categoria: linha?.categoria ?? campos.id_categoria_label ?? null,
      titulo: linha?.titulo ?? campos.titulo ?? null,
      descricao: linha?.descricao ?? campos.descricao ?? null,
      valor: linha?.valor ?? null,
      pagamento: campos.data_pagamento || null,
      campos,
    },
  };
}

/* ------------------------------------------------------------------ rotas */

const ROTAS = [
  ['/clientes', (q) => listarClientes(q)],
  ['/clientes/:id', (q, id) => detalharCliente(id)],
  ['/clientes/:id/historico', (q, id) => historicoCliente(id, q)],
  ['/orcamentos/:id', (q, id) => detalharOrcamento(id)],
  ['/orcamentos/:id/historico', (q, id) => historicoOrcamento(id)],
  ['/logistica', (q) => listarLogistica(q)],
  ['/logistica/:id', (q, id) => detalharLogistica(id)],
  ['/transportadoras', () => listarTransportadoras()],
  ['/transportadoras/:id', (q, id) => detalharTransportadora(id)],
  ['/produtos', (q) => listarProdutos(q)],
  ['/produtos/:id', (q, id) => detalharProduto(id)],
  ['/notas-fiscais/:id', (q, id) => detalharNota(id)],
  ['/notas-fiscais/:id/pdf', (q, id) => arquivoDaNota(id, 'pdf')],
  ['/notas-fiscais/:id/xml', (q, id) => arquivoDaNota(id, 'xml')],
  ['/faturas/:id', (q, id) => detalharFatura(id)],
  ['/contas-a-pagar', (q) => listarContasAPagar(q)],
  ['/contas-a-pagar/:id', (q, id) => detalharContaAPagar(id)],
  ['/royalties', (q) => listarContasAPagar(q, { soRoyalties: true })],
  ['/royalties/:id', (q, id) => detalharContaAPagar(id, { soRoyalties: true })],
  ['/boletos', (q) => listarBoletos(q)],
  ['/boletos/:id/pdf', (q, id) => arquivoDoBoleto(id)],
  ['/faturamento/vendedores', () => listarVendedoresDoFaturamento()],
  ['/faturamento/excel', (q) => relatorioDeFaturamento(q, 'excel')],
  ['/faturamento/pdf', (q) => relatorioDeFaturamento(q, 'pdf')],
].map(([path, run]) => ({
  path,
  run,
  re: new RegExp(`^${path.replace(':id', '(\\d+)')}$`),
}));

export const PORTAL_GETS = ROTAS.map((r) => `GET ${r.path}`);

/** @returns {Promise<null | object>} null = não é uma rota deste módulo */
export async function handlePortalGet(path, q) {
  for (const rota of ROTAS) {
    const m = path.match(rota.re);
    if (m) return rota.run(q, m[1] ? Number(m[1]) : undefined);
  }
  return null;
}
