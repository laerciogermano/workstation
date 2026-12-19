/**
 * Regras do Ped. Checklist (pós-venda), sem I/O. Card Trello Fornetech Klr7pvR8.
 *
 *   1 comprado (por item) → libera a previsão de entrega do item
 *   2 chegou (por item)   → todos chegaram libera o 3
 *   3 NF emitida          → manual por enquanto; libera o 4
 *   4 boleto emitido      → manual por enquanto; libera o 5
 *   5 enviado ao cliente  → libera a previsão de entrega ao cliente
 *   6 recebido pelo cliente = concluído (pagamento fica no contas a receber)
 */

/** Checkpoints do pedido (3–6), em ordem. */
const DO_PEDIDO = [
  { numero: 3, chave: 'nfEmitida', label: 'NF emitida' },
  { numero: 4, chave: 'boletoEmitido', label: 'Boleto emitido' },
  { numero: 5, chave: 'enviado', label: 'Enviado ao cliente' },
  { numero: 6, chave: 'recebido', label: 'Recebido pelo cliente' },
];

export const ETAPAS = {
  sem_itens: 'Sem itens',
  aguardando_compra: 'Aguardando compra',
  aguardando_chegada: 'Aguardando chegada',
  emitir_nf: 'Emitir NF',
  emitir_boleto: 'Emitir boleto',
  enviar_cliente: 'Enviar ao cliente',
  aguardando_cliente: 'Enviado – aguardando cliente',
  concluido: 'Concluído',
};

export function httpError(status, message, extra = {}) {
  return Object.assign(new Error(message), { status, expose: true, ...extra });
}

const bool = { tipo: 'booleano', ok: (v) => typeof v === 'boolean' };
const data = {
  tipo: 'data AAAA-MM-DD ou null',
  ok: (v) =>
    v === null ||
    (typeof v === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(v) &&
      !Number.isNaN(Date.parse(v)) &&
      new Date(v).toISOString().startsWith(v)),
};
const texto = {
  tipo: 'texto (até 5000) ou null',
  ok: (v) => v === null || (typeof v === 'string' && v.length <= 5000),
};

const CAMPOS_PEDIDO = {
  nfEmitida: bool,
  boletoEmitido: bool,
  enviado: bool,
  recebido: bool,
  previsaoEntregaCliente: data,
  observacao: texto,
};
const CAMPOS_ITEM = {
  comprado: bool,
  chegou: bool,
  previsaoEntrega: data,
  observacao: texto,
};

const ehObjeto = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

function validarCampos(obj, campos, onde) {
  for (const [k, v] of Object.entries(obj)) {
    const regra = Object.hasOwn(campos, k) ? campos[k] : null;
    if (!regra) throw httpError(400, `campo não aceito em ${onde}: ${k}`);
    if (!regra.ok(v)) throw httpError(400, `${onde}.${k} deve ser ${regra.tipo}`);
  }
  return obj;
}

/** Valida o formato do PATCH (400). As regras de etapa (422) ficam em `aplicar`. */
export function lerMudancas(body) {
  if (!ehObjeto(body)) throw httpError(400, 'envie um objeto JSON');
  const { versao, itens = [], ...pedido } = body;
  if (!Number.isInteger(versao) || versao < 0) {
    throw httpError(400, 'versao obrigatória (inteiro, a última lida)');
  }
  validarCampos(pedido, CAMPOS_PEDIDO, 'pedido');
  if (!Array.isArray(itens)) throw httpError(400, 'itens deve ser um array');
  const vistos = new Set();
  const dosItens = itens.map((item) => {
    if (!ehObjeto(item)) throw httpError(400, 'cada item deve ser um objeto');
    const { idProduto, ...campos } = item;
    if (!Number.isSafeInteger(idProduto) || idProduto <= 0) {
      throw httpError(400, `idProduto inválido: ${JSON.stringify(idProduto)}`);
    }
    if (vistos.has(idProduto)) throw httpError(400, `idProduto repetido: ${idProduto}`);
    vistos.add(idProduto);
    if (!Object.keys(campos).length) throw httpError(400, `nenhum campo no item ${idProduto}`);
    return [idProduto, validarCampos(campos, CAMPOS_ITEM, `itens.${idProduto}`)];
  });
  if (!Object.keys(pedido).length && !dosItens.length) {
    throw httpError(400, 'nenhum campo para gravar');
  }
  return { versao, pedido, itens: dosItens };
}

function regra(message, campo) {
  return httpError(422, message, { body: { campo } });
}

/** Aplica um booleano e carimba/apaga o `<chave>Em`. */
function marcar(alvo, chave, valor, agora) {
  if (valor && !alvo[chave]) alvo[`${chave}Em`] = agora;
  if (!valor) delete alvo[`${chave}Em`];
  alvo[chave] = valor;
}

function aplicarCampos(alvo, campos, agora) {
  for (const [k, v] of Object.entries(campos)) {
    if (typeof v === 'boolean') marcar(alvo, k, v, agora);
    else if (v === null || v === '') delete alvo[k];
    else alvo[k] = v;
  }
}

/**
 * Devolve o novo `marcas` ou lança 422. As travas valem para o que muda neste
 * PATCH, conferidas contra o estado final: dá para marcar várias etapas de uma
 * vez, e um item novo vindo do portal não bloqueia edições sem relação.
 * @param {object} atual marcas gravadas ({ itens: { [idProduto]: {...} }, ...})
 * @param {{ idProduto: number }[]} itensPortal
 */
export function aplicar(atual, mudancas, itensPortal, agora) {
  const novo = structuredClone(atual);
  novo.itens ??= {};
  const ids = new Set(itensPortal.map((i) => i.idProduto));

  for (const [id, campos] of mudancas.itens) {
    if (!ids.has(id)) throw httpError(400, `item ${id} não existe neste pedido no portal`);
    const antes = atual.itens?.[id] ?? {};
    const item = (novo.itens[id] ??= {});
    aplicarCampos(item, campos, agora);

    if (campos.previsaoEntrega && !item.comprado) {
      throw regra(`item ${id}: marque "comprado" antes de preencher a previsão de entrega`, 'previsaoEntrega');
    }
    if (campos.chegou === true && !item.comprado) {
      throw regra(`item ${id}: marque "comprado" antes de "chegou"`, 'chegou');
    }
    if (antes.comprado && !item.comprado) {
      if (item.chegou) throw regra(`item ${id}: desmarque "chegou" antes de desmarcar "comprado"`, 'comprado');
      delete item.previsaoEntrega;
    }
    if (antes.chegou && !item.chegou && (novo.nfEmitida ?? false) && mudancas.pedido.nfEmitida !== false) {
      throw regra(`item ${id}: desmarque "NF emitida" antes de desmarcar "chegou"`, 'chegou');
    }
  }

  aplicarCampos(novo, mudancas.pedido, agora);

  const todosChegaram =
    itensPortal.length > 0 && itensPortal.every((i) => novo.itens[i.idProduto]?.chegou);
  DO_PEDIDO.forEach((cp, i) => {
    const era = Boolean(atual[cp.chave]);
    const ficou = Boolean(novo[cp.chave]);
    if (!era && ficou) {
      if (i === 0 && !todosChegaram) {
        throw regra('a NF só é liberada quando todos os itens do pedido chegaram', cp.chave);
      }
      if (i > 0 && !novo[DO_PEDIDO[i - 1].chave]) {
        throw regra(`marque "${DO_PEDIDO[i - 1].label}" antes de "${cp.label}"`, cp.chave);
      }
    }
    const seguinte = DO_PEDIDO[i + 1];
    if (era && !ficou && seguinte && novo[seguinte.chave]) {
      throw regra(`desmarque "${seguinte.label}" antes de desmarcar "${cp.label}"`, cp.chave);
    }
  });

  if (mudancas.pedido.previsaoEntregaCliente && !novo.enviado) {
    throw regra('marque "Enviado ao cliente" antes de preencher a previsão de entrega', 'previsaoEntregaCliente');
  }
  if (atual.enviado && !novo.enviado) delete novo.previsaoEntregaCliente;

  return novo;
}

function etapaDe(m, total, comprados, chegaram) {
  if (m.recebido) return 'concluido';
  if (m.enviado) return 'aguardando_cliente';
  if (!total) return 'sem_itens';
  if (comprados < total) return 'aguardando_compra';
  if (chegaram < total) return 'aguardando_chegada';
  if (!m.nfEmitida) return 'emitir_nf';
  if (!m.boletoEmitido) return 'emitir_boleto';
  return 'enviar_cliente';
}

/** Junta a linha do banco (snapshot do portal + marcas) no formato da tela. */
export function montar(linha, agora = new Date()) {
  const m = linha.marcas;
  const itens = (linha.itens ?? []).map((i) => {
    const x = m.itens?.[i.idProduto] ?? {};
    return {
      idProduto: i.idProduto,
      produto: i.produto,
      quantidade: i.quantidade,
      comprado: Boolean(x.comprado),
      compradoEm: x.compradoEm ?? null,
      previsaoLiberada: Boolean(x.comprado),
      previsaoEntrega: x.previsaoEntrega ?? null,
      chegou: Boolean(x.chegou),
      chegouEm: x.chegouEm ?? null,
      chegouLiberado: Boolean(x.comprado),
      observacao: x.observacao ?? null,
    };
  });
  const total = itens.length;
  const comprados = itens.filter((i) => i.comprado).length;
  const chegaram = itens.filter((i) => i.chegou).length;
  const completo = (n) => total > 0 && n === total;

  const checkpoints = [
    { numero: 1, chave: 'comprado', label: 'Comprado', feito: completo(comprados), liberado: total > 0, feitos: comprados, total },
    { numero: 2, chave: 'chegou', label: 'Chegou', feito: completo(chegaram), liberado: comprados > 0, feitos: chegaram, total },
    ...DO_PEDIDO.map((cp, i) => ({
      ...cp,
      feito: Boolean(m[cp.chave]),
      feitoEm: m[`${cp.chave}Em`] ?? null,
      liberado: i === 0 ? completo(chegaram) : Boolean(m[DO_PEDIDO[i - 1].chave]),
      ...(cp.chave === 'enviado' ? { previsaoEntrega: m.previsaoEntregaCliente ?? null } : {}),
    })),
  ];

  const etapa = etapaDe(m, total, comprados, chegaram);
  // Etapas 1 e 2 contam proporcional aos itens; 3–6 valem um ponto cada.
  const pontos =
    (total ? (comprados + chegaram) / total : 0) + DO_PEDIDO.filter((cp) => m[cp.chave]).length;
  const referencia = linha.atualizado_em ?? linha.criado_em;

  return {
    pedidoId: Number(linha.pedido_id),
    versao: linha.versao,
    data: linha.portal.data ?? null,
    cliente: linha.portal.cliente ?? null,
    vendedor: linha.portal.vendedor ?? null,
    valor: linha.portal.total ?? null,
    orcamento: linha.portal.orcamento ?? null,
    statusPortal: linha.portal.status ?? null,
    etapa,
    etapaLabel: ETAPAS[etapa],
    progresso: etapa === 'concluido' ? 100 : Math.round((pontos / 6) * 100),
    itensResumo: { total, comprados, chegaram },
    checkpoints,
    observacao: m.observacao ?? null,
    atualizadoEm: linha.atualizado_em ? new Date(linha.atualizado_em).toISOString() : null,
    diasParado:
      etapa === 'concluido' ? 0 : Math.max(0, Math.floor((agora - new Date(referencia)) / 864e5)),
    itens,
  };
}
