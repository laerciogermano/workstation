/**
 * Permissões, perfis padrão (personas) e qual permissão cada rota exige.
 *
 * Permissão = "<recurso>:<ação>". Cada perfil tem uma lista de permissões e um escopo:
 *   - 'todos'  : vê os dados da franquia inteira (e pode usar as rotas ao vivo do portal);
 *   - 'proprio': só as vendas do próprio vendedor, e só pelas rotas /db (que filtram por vendedor).
 * Os perfis abaixo são só o ponto de partida: o admin cria, edita e remove perfis.
 */

export const PERMISSOES = {
  'orcamentos:ler': 'Ver orçamentos',
  'pedidos:ler': 'Ver pedidos',
  'pedidos:editar': 'Editar pedido (grava no portal)',
  'notas-fiscais:ler': 'Ver notas fiscais',
  'faturas:ler': 'Ver contas a receber',
  'contas-a-pagar:ler': 'Ver contas a pagar e royalties',
  'faturamento:ler': 'Ver faturamento e resumo do dashboard',
  'fluxo-previsto:ler': 'Ver fluxo previsto',
  'clientes:ler': 'Ver clientes',
  'logistica:ler': 'Ver logística',
  'transportadoras:ler': 'Ver transportadoras',
  'produtos:ler': 'Ver produtos',
  'boletos:ler': 'Ver boletos',
  'chamados:ler': 'Ver chamados',
  'notificacoes:ler': 'Ver notificações',
  'checklist:ler': 'Ver checklist de pedidos',
  'checklist:editar': 'Marcar checklist de pedidos',
  'pos-venda:ler': 'Ver pós-venda',
  'pos-venda:editar': 'Atualizar pós-venda',
  'transacoes:ler': 'Ver transações bancárias e custos',
  'transacoes:editar': 'Importar extrato, categorizar e vincular transações a pedidos',
  'estoque:ler': 'Ver estoque',
  'estoque:editar': 'Criar/editar estoque e lançar movimentos',
  'capital:ler': 'Ver o capital da empresa (balanço mensal)',
  'capital:editar': 'Lançar e editar itens do balanço de capital',
  'cartoes:ler': 'Ver cartões e lançamentos mensais',
  'cartoes:editar': 'Lançar e editar cartões, faturas e lançamentos',
  'leads:ler': 'Ver leads de prospecção',
  'leads:editar': 'Importar e editar leads',
  'campanhas:ler': 'Ver campanhas de e-mail e quem abriu',
  'campanhas:editar': 'Criar, disparar e pausar campanhas de e-mail',
  'fluxo-caixa:ler': 'Ver o fluxo de caixa previsto × real',
  'fluxo-caixa:editar': 'Lançar e editar o fluxo de caixa previsto',
  'kanban:ler': 'Ver o quadro kanban',
  'kanban:editar': 'Criar, mover e configurar cards e colunas do kanban',
  'vendas:ler': 'Ver vendas com custo, valor final e margem',
  'vendas:editar': 'Criar/editar vendas',
  'sistema:ler': 'Ver saúde do sistema',
  'usuarios:admin': 'Gerenciar usuários',
  'perfis:admin': 'Gerenciar perfis e permissões',
};

export const TODAS = Object.keys(PERMISSOES);
const ler = (...r) => r.map((x) => `${x}:ler`);

export const PERFIS_PADRAO = [
  {
    nome: 'admin',
    descricao: 'Acesso total, inclusive usuários e perfis. Não pode ser editado.',
    escopo: 'todos',
    sistema: true,
    permissoes: TODAS,
  },
  {
    nome: 'gerente',
    descricao: 'Vê toda a operação comercial e financeira; não administra usuários.',
    escopo: 'todos',
    permissoes: [
      ...ler('orcamentos', 'pedidos', 'notas-fiscais', 'faturas', 'contas-a-pagar', 'faturamento', 'fluxo-previsto', 'clientes',
        'logistica', 'transportadoras', 'produtos', 'boletos', 'chamados', 'notificacoes', 'checklist',
        'pos-venda', 'estoque', 'vendas', 'transacoes', 'capital', 'cartoes', 'fluxo-caixa', 'leads', 'kanban', 'sistema'),
      'leads:editar', 'kanban:editar', 'campanhas:ler', 'campanhas:editar',
      'pedidos:editar',
    ],
  },
  {
    nome: 'vendedor',
    descricao: 'Só as próprias vendas: orçamentos, pedidos, faturas, notas, clientes e faturamento.',
    escopo: 'proprio',
    permissoes: ler('orcamentos', 'pedidos', 'notas-fiscais', 'faturas', 'faturamento', 'clientes', 'produtos',
      'logistica', 'boletos'),
  },
  {
    nome: 'financeiro',
    descricao: 'Contas a receber, notas, boletos, faturamento e fluxo previsto da franquia.',
    escopo: 'todos',
    permissoes: [
      ...ler('faturas', 'contas-a-pagar', 'notas-fiscais', 'boletos', 'faturamento', 'fluxo-previsto', 'pedidos', 'clientes', 'transacoes', 'capital', 'cartoes', 'fluxo-caixa'),
      'transacoes:editar', 'capital:editar', 'cartoes:editar', 'fluxo-caixa:editar',
    ],
  },
  {
    nome: 'logistica',
    descricao: 'Logística, transportadoras e checklist/pós-venda dos pedidos.',
    escopo: 'todos',
    permissoes: [
      ...ler('pedidos', 'logistica', 'transportadoras', 'checklist', 'pos-venda', 'estoque'),
      'checklist:editar',
      'pos-venda:editar',
    ],
  },
  {
    nome: 'compras',
    descricao: 'Compra de produtos: checklist de compra, produtos e estoque.',
    escopo: 'todos',
    permissoes: [...ler('pedidos', 'produtos', 'checklist', 'estoque'), 'checklist:editar', 'estoque:editar'],
  },
];

/* ------------------------------------------------------------ rotas → permissão */

const RECURSO = {
  orcamentos: 'orcamentos',
  pedidos: 'pedidos',
  'notas-fiscais': 'notas-fiscais',
  faturas: 'faturas',
  'contas-a-pagar': 'contas-a-pagar',
  royalties: 'contas-a-pagar',
  faturamento: 'faturamento',
  dashboard: 'faturamento',
  'fluxo-previsto': 'fluxo-previsto',
  clientes: 'clientes',
  logistica: 'logistica',
  transportadoras: 'transportadoras',
  produtos: 'produtos',
  boletos: 'boletos',
  chamados: 'chamados',
  notificacoes: 'notificacoes',
  checklist: 'checklist',
  'pos-venda': 'pos-venda',
  estoque: 'estoque',
  vendas: 'vendas',
  indicadores: 'vendas',
  transacoes: 'transacoes',
  capital: 'capital',
  cartoes: 'cartoes',
  leads: 'leads',
  campanhas: 'campanhas',
  kanban: 'kanban',
  'fluxo-caixa': 'fluxo-caixa',
  health: 'sistema',
  'sync-status': 'sistema',
};

/**
 * @returns {{ permissao: string|null, ao_vivo: boolean }}
 *   permissao null = basta estar autenticado. ao_vivo = rota que lê o portal (exige escopo 'todos').
 */
export function exigencia(method, path) {
  const noDb = path === '/db' || path.startsWith('/db/');
  const sub = noDb ? path.slice(3) || '/' : path;
  const seg = sub.split('/')[1] || '';
  const recurso = RECURSO[seg];
  if (!recurso) {
    // Só estas rotas bastam estar autenticado; qualquer outra não mapeada é negada a contas de usuário.
    const livre = (noDb && seg === '') || ['', 'catalog', 'auth', 'admin'].includes(seg) && !noDb;
    return { permissao: null, ao_vivo: false, negar: !livre };
  }
  const escrita = !['GET', 'HEAD'].includes(method);
  const acao = recurso === 'sistema' ? 'ler' : escrita ? 'editar' : 'ler';
  const aoVivo = !noDb && !['indicadores', 'checklist', 'pos-venda', 'estoque', 'capital', 'cartoes', 'fluxo-caixa', 'leads', 'campanhas', 'kanban', 'health'].includes(seg);
  return { permissao: `${recurso}:${acao}`, ao_vivo: aoVivo };
}

/** @param {{ admin?: boolean, permissoes: Set<string>|'*', escopo: string }} p */
export function pode(p, permissao) {
  return p.permissoes === '*' || p.permissoes.has(permissao);
}

/**
 * Decisão de acesso: null = liberado, senão { status, error }.
 */
export function decidir(principal, method, path) {
  const { permissao, ao_vivo, negar } = exigencia(method, path);
  if (negar && principal.permissoes !== '*') return { status: 403, error: 'rota não liberada para este perfil' };
  if (permissao && !pode(principal, permissao)) {
    return { status: 403, error: `sem permissão: ${permissao}` };
  }
  if (ao_vivo && principal.escopo !== 'todos') {
    return {
      status: 403,
      error: 'perfil restrito às próprias vendas: use as rotas /db/…, que filtram por vendedor',
    };
  }
  return null;
}
