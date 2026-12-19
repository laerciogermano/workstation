/**
 * Edição de pedido no portal do franqueado.
 *
 * O portal não tem PATCH: o botão Salvar faz
 *   $.post('ajax/pedidos/salvar.php?url_sistema=franqueado', form.serialize())
 * com o formulário inteiro, incluindo o que foi injetado por AJAX (itens, faturas,
 * galeria) e os totais recalculados por total(). Campo que falta = campo apagado,
 * então aqui remontamos o mesmo payload e trocamos só o que o cliente pediu.
 */
import { BASE, fetchAjax, fetchPageHtml } from './portal.js';
import { LOCKED_FRANQUIA_ID } from './franquia.js';

export const CAMPOS_EDITAVEIS = [
  'data', 'id_vendedor', 'ie', 'isento_ie', 'contribuinte_icms',
  'email', 'telefone',
  'cep', 'endereco', 'numero', 'complemento', 'bairro', 'cidade', 'estado',
  'prazo_entrega', 'forma_pagamento', 'pagamento', 'frete', 'frete_valor',
  'local_entrega', 'numero_nota', 'vencimento', 'data_entrega', 'recebido_por',
  'observacao', 'observacao_interna', 'ordemdecompra',
  'desconto', 'desconto_tipo',
];

function httpError(status, message) {
  return Object.assign(new Error(message), { status, expose: true });
}

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

function decode(s) {
  return s.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (_, e) => {
    if (e[0] !== '#') return NAMED[e.toLowerCase()];
    return String.fromCodePoint(
      e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1)),
    );
  });
}

function attrs(tag) {
  const out = {};
  const body = tag.replace(/^<\w+/, '').replace(/\/?>$/, '');
  for (const m of body.matchAll(
    /([^\s"'=<>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g,
  )) {
    const k = m[1].toLowerCase();
    if (!(k in out)) out[k] = decode(m[2] ?? m[3] ?? m[4] ?? '');
  }
  return out;
}

const TAG = `(?:[^>"']|"[^"]*"|'[^']*')*>`;
export const stripInert = (html) =>
  html.replace(/<!--[\s\S]*?-->|<script\b[\s\S]*?<\/script>/gi, '');

/** Controles que o jQuery serialize() enviaria, na ordem do documento. */
export function parseControls(html) {
  const out = [];
  const re = new RegExp(
    `<textarea\\b(${TAG})([\\s\\S]*?)</textarea>|<select\\b(${TAG})([\\s\\S]*?)</select>|<input\\b${TAG}`,
    'gi',
  );
  for (const m of html.matchAll(re)) {
    if (m[1] !== undefined) {
      const a = attrs(`<textarea${m[1]}`);
      if (!a.name || 'disabled' in a) continue;
      let value = decode(m[2].replace(/^\r?\n/, ''));
      // o summernote reescreve o textarea via innerHTML, que serializa U+00A0 como &nbsp;
      if (/\bsummernote\b/.test(a.class || '')) value = value.replace(/&(?!(?:\w+|#\d+|#x[\da-f]+);)/gi, '&amp;').replace(/\u00a0/g, '&nbsp;');
      out.push({ name: a.name, value });
    } else if (m[3] !== undefined) {
      const a = attrs(`<select${m[3]}`);
      if (!a.name || 'disabled' in a) continue;
      const options = [
        ...m[4].matchAll(new RegExp(`<option\\b(${TAG})([^<]*)`, 'gi')),
      ].map((o) => {
        const oa = attrs(`<option${o[1]}`);
        const label = decode(o[2]).replace(/\s+/g, ' ').trim();
        return { value: oa.value ?? label, label, selected: 'selected' in oa };
      });
      const sel = options.filter((o) => o.selected).at(-1) ?? options[0];
      if (!sel) continue;
      out.push({ name: a.name, value: sel.value, label: sel.label, options: options.map((o) => o.value) });
    } else {
      const a = attrs(m[0]);
      const type = (a.type || 'text').toLowerCase();
      if (!a.name || 'disabled' in a) continue;
      if (['submit', 'button', 'image', 'reset', 'file'].includes(type)) continue;
      if ((type === 'checkbox' || type === 'radio') && !('checked' in a)) continue;
      out.push({
        name: a.name,
        value: a.value ?? (type === 'checkbox' || type === 'radio' ? 'on' : ''),
        upper: /toUpperCase/.test(a.oninput || ''),
      });
    }
  }
  return out;
}

/** Equivalente ao ajuste_ids_produtos() da tela. */
function numerarSubitens(controls) {
  let i = -1;
  for (const c of controls) {
    if (c.name === 'produto[]') i++;
    else if (i >= 0 && /\[\d*\]\[\]$/.test(c.name)) {
      c.name = c.name.replace(/\[\d*\]\[\]$/, `[${i}][]`);
    }
  }
}

function num(s) {
  const n = parseFloat(String(s ?? '').trim().replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
}

/** number_format() do portal: arredonda com Math.round, não com toFixed. */
function round2(n) {
  return Math.round(n * 100) / 100;
}

function br(n) {
  const [int, dec] = round2(n).toFixed(2).split('.');
  return `${int.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${dec}`;
}

/** Equivalente ao total() da tela. */
function recalcularTotais(controls) {
  const all = (name) => controls.filter((c) => c.name === name);
  const one = (name) => all(name)[0];
  const qtd = all('quantidade[]');
  const extra = all('valor_extra[]');
  const lucro = all('lucro[]');
  let soma = 0;
  all('valor[]').forEach((c, i) => {
    const q = parseInt(qtd[i]?.value, 10) || 0;
    let unit = num(c.value);
    unit += unit * (num(lucro[i]?.value) / 100);
    if (q) unit += num(extra[i]?.value) / q;
    soma += round2(unit) * q;
  });
  let desconto = num(one('desconto')?.value);
  if (one('desconto_tipo')?.value === 'porcentagem') desconto = soma * (desconto / 100);
  desconto = Number(desconto.toFixed(2));
  const set = (name, v) => all(name).forEach((c) => (c.value = v));
  set('desconto_valor', br(desconto));
  set('subtotal', br(soma));
  set('total', br(Number((soma - desconto).toFixed(2))));
}

function appendInto(html, openRe, closeTag, extra) {
  const m = openRe.exec(html);
  if (!m) throw new Error(`formulário do portal mudou: ${openRe}`);
  const end = html.indexOf(closeTag, m.index + m[0].length);
  if (end < 0) throw new Error(`formulário do portal mudou: sem ${closeTag}`);
  return html.slice(0, end) + extra + html.slice(end);
}

/** Lê a tela de edição (+ AJAX dela) e devolve os controles como o browser enviaria. */
export async function carregarFormulario(pedidoId, opts = {}) {
  const { html: page } = await fetchPageHtml(
    'pedidos_edicao',
    { id_pedido: pedidoId, action: 'editar' },
    opts,
  );
  const formMatch = stripInert(page).match(
    /<form\b[^>]*action=["']franqueado\/\?page=pedidos_edicao["'][^>]*>[\s\S]*?<\/form>/i,
  );
  if (!formMatch || !/class="[^"]*\bsalvar\b/.test(formMatch[0])) {
    throw httpError(409, 'pedido não está editável no portal');
  }
  // Pedido travado: a tela põe tudo readonly e troca os textareas por div.
  if (/\$\('\.side-app :input'\)\.attr\('readonly', true\)/.test(page)) {
    throw httpError(409, 'pedido travado para edição no portal');
  }
  let form = formMatch[0];

  const ajax = async (path, params) => {
    const { body } = await fetchAjax(`/franqueado/ajax/${path}`, params, { method: 'POST' });
    return stripInert(body);
  };

  const itens = await ajax('pedidos/produtos.php', { id_pedido: pedidoId });
  if (!/name=["']produto\[\]["']/.test(itens) && itens.trim()) {
    throw new Error('resposta inesperada de produtos.php');
  }
  form = appendInto(form, /<table\b[^>]*\btable-produtos\b[^>]*>[\s\S]*?<tbody[^>]*>/i, '</tbody>', itens);

  const idsFatura = [...page.matchAll(/ids_faturas\.push\(\s*['"]?(\d+)/g)].map((m) => m[1]);
  let faturas = '';
  for (const id of idsFatura) faturas += await ajax('pedidos/fatura.php', { id_fatura: id });
  if (faturas) {
    form = appendInto(form, /<table\b[^>]*\bfaturas\b[^>]*>[\s\S]*?<tbody[^>]*>/i, '</tbody>', faturas);
  }

  for (const box of form.match(/<div\b[^>]*\bbox-arquivos\b[^>]*>/gi) || []) {
    const a = attrs(box);
    const { body } = await fetchAjax(
      `/franqueado/ajax/${a.id_value ? 'gerar_galeria.php' : 'gerar_galeria_temp.php'}`,
      a,
      { method: 'POST' },
    );
    const idGaleria = body.match(/id_galeria\s*=\s*["'](\d+)/)?.[1];
    let arquivos = '';
    if (idGaleria) {
      const res = await fetchAjax('/painel/ajax/galeria.php', { id_galeria: idGaleria }, { method: 'POST' });
      arquivos = stripInert(res.body);
    }
    form = form.replace(box, () => box + stripInert(body) + arquivos);
  }

  const controls = parseControls(form);
  numerarSubitens(controls);
  recalcularTotais(controls);

  const get = (name) => controls.find((c) => c.name === name)?.value;
  if (Number(get('id_pedido')) !== Number(pedidoId)) {
    throw new Error('o portal devolveu o formulário de outro pedido');
  }
  if (Number(get('id_franqueado')) !== LOCKED_FRANQUIA_ID) {
    throw httpError(403, 'pedido fora da franquia permitida');
  }
  return controls;
}

/** Aplica `campos` nos controles (in place) e devolve o que mudou. */
export function aplicarCampos(controls, campos) {
  if (!campos || typeof campos !== 'object' || Array.isArray(campos) || !Object.keys(campos).length) {
    throw httpError(400, 'envie um objeto JSON com ao menos um campo');
  }
  const alteracoes = {};
  for (const [name, raw] of Object.entries(campos)) {
    if (!CAMPOS_EDITAVEIS.includes(name)) throw httpError(400, `campo não editável: ${name}`);
    if (typeof raw !== 'string' && typeof raw !== 'number') {
      throw httpError(400, `valor de ${name} deve ser string ou número`);
    }
    const c = controls.find((x) => x.name === name);
    if (!c) throw httpError(409, `campo ${name} não está no formulário deste pedido`);
    let value = String(raw);
    if (c.upper) value = value.toUpperCase();
    if (c.options && !c.options.includes(value)) {
      throw httpError(400, `valor inválido para ${name}; opções: ${c.options.join(', ')}`);
    }
    if (value !== c.value) alteracoes[name] = { de: c.value, para: value };
    c.value = value;
  }
  recalcularTotais(controls);
  return alteracoes;
}

export function serializar(controls) {
  const body = new URLSearchParams();
  for (const c of controls) {
    // enviar=1 é o botão "Enviar", que bloqueia o pedido: esta rota só salva.
    body.append(c.name, c.name === 'enviar' ? '0' : c.value.replace(/\r?\n/g, '\r\n'));
  }
  return body;
}

export async function editarPedido(pedidoId, campos, { dryRun = false } = {}) {
  const controls = await carregarFormulario(pedidoId);
  const alteracoes = aplicarCampos(controls, campos);
  if (dryRun || !Object.keys(alteracoes).length) {
    return { salvo: false, dryRun, alteracoes };
  }

  // Sem retry: a leitura acima já renovou a sessão, e repetir um POST de escrita não é seguro.
  const { cookie } = await fetchPageHtml('pedidos_edicao', { id_pedido: pedidoId, action: 'editar' });
  const res = await fetch(`${BASE}/franqueado/ajax/pedidos/salvar.php?url_sistema=franqueado`, {
    method: 'POST',
    headers: {
      Cookie: cookie,
      'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
      'X-Requested-With': 'XMLHttpRequest',
    },
    body: serializar(controls),
    redirect: 'manual',
    signal: AbortSignal.timeout(30_000),
  });
  const portal = Buffer.from(await res.arrayBuffer()).toString('latin1');
  if (res.status !== 200) throw httpError(502, `portal respondeu ${res.status} ao salvar`);

  // O portal responde 200 com HTML/script até em erro: a confirmação é reler o pedido.
  const depois = await carregarFormulario(pedidoId);
  const divergentes = Object.entries(alteracoes)
    .filter(([name, { para }]) => depois.find((c) => c.name === name)?.value !== para)
    .map(([name]) => name);
  return {
    salvo: divergentes.length === 0,
    dryRun: false,
    alteracoes,
    ...(divergentes.length ? { divergentes } : {}),
    respostaPortal: portal.trim().slice(0, 500),
  };
}
