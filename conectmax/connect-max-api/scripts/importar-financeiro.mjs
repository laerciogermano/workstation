#!/usr/bin/env node
/**
 * Importa capital (balanço mensal), cartões e fluxo previsto a partir do JSON gerado por xlsx-financeiro-para-json.py.
 *
 *   python3 scripts/xlsx-financeiro-para-json.py capital "<Balanço_Capital.xlsx>" capital.json
 *   python3 scripts/xlsx-financeiro-para-json.py cartoes "<Cartões.xlsx>" cartoes.json
 *   node scripts/importar-financeiro.mjs capital.json cartoes.json [--dry-run]
 *
 * Direto no banco (DB_HOST/DB_PASSWORD) ou pela API publicada (API_URL + API_KEY com capital:editar e cartoes:editar).
 * Idempotente: item de capital igual (mês, lado, categoria, descrição) é pulado; mês de cartão que já tem lançamentos é pulado.
 */
import { readFile } from 'node:fs/promises';

const args = process.argv.slice(2);
const dry = args.includes('--dry-run');
const arquivos = args.filter((a) => !a.startsWith('--'));
if (!arquivos.length) { console.error('uso: importar-financeiro.mjs <capital.json|cartoes.json…> [--dry-run]'); process.exit(1); }

const viaApi = Boolean(process.env.API_URL);
let H = {};
if (!viaApi) {
  const [c, k, f] = await Promise.all([import('../src/capital.js'), import('../src/cartoes.js'), import('../src/fluxo-caixa.js')]);
  H = { capital: c.handleCapital, cartoes: k.handleCartoes, fluxo: f.handleFluxo };
}
async function chamar(metodo, path, corpo, q = {}) {
  if (viaApi) {
    const qs = new URLSearchParams(q).toString();
    const r = await fetch(process.env.API_URL.replace(/\/$/, '') + path + (qs ? '?' + qs : ''), {
      method: metodo,
      headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.API_KEY}` },
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.error || `HTTP ${r.status}`), { status: r.status });
    return j;
  }
  const h = path.startsWith('/capital') ? H.capital : path.startsWith('/fluxo-caixa') ? H.fluxo : H.cartoes;
  return h(metodo, path, q, async () => corpo);
}

for (const f of arquivos) {
  const d = JSON.parse(await readFile(f, 'utf8'));
  if (d.tipo === 'capital') {
    let novos = 0, ja = 0;
    for (const it of d.itens) {
      if (dry) { novos++; continue; }
      try { await chamar('POST', '/capital', it); novos++; } catch (e) { if (e.status === 409) ja++; else throw e; }
    }
    console.log(`${f}: capital — ${novos} item(ns) ${dry ? 'a importar' : 'novos'} · ${ja} já existiam`);
  } else if (d.tipo === 'cartoes') {
    const ids = new Map();
    if (!dry) {
      for (const c of d.cartoes) {
        try { ids.set(c.nome, (await chamar('POST', '/cartoes', { nome: c.nome, limiteTotal: c.limiteTotal })).cartao.id); } catch (e) { if (e.status !== 409) throw e; }
      }
      for (const c of (await chamar('GET', '/cartoes')).cartoes) ids.set(c.nome, c.id);
      for (const fa of d.faturas) await chamar('PUT', '/cartoes/faturas', { cartaoId: ids.get(fa.cartao), mes: fa.mes, vencimento: fa.vencimento, limiteTotal: fa.limiteTotal });
    }
    const porMes = new Map();
    for (const l of d.lancamentos) (porMes.get(l.mes) ?? porMes.set(l.mes, []).get(l.mes)).push(l);
    let novos = 0, pulados = 0;
    for (const [mes, ls] of [...porMes].sort()) {
      if (dry) { novos += ls.length; continue; }
      if ((await chamar('GET', '/cartoes/lancamentos', null, { mes, limite: 1 })).totalRegistros) { pulados += ls.length; continue; }
      for (const l of ls) { await chamar('POST', '/cartoes/lancamentos', { cartaoId: ids.get(l.cartao), mes: l.mes, data: l.data, pedido: l.pedido, produto: l.produto, valor: l.valor, conferido: l.conferido }); novos++; }
    }
    console.log(`${f}: cartões — ${d.cartoes.length} cartão(ões), ${d.faturas.length} fatura(s), ${novos} lançamento(s) ${dry ? 'a importar' : 'novos'} · ${pulados} pulados (mês já importado)`);
  } else if (d.tipo === 'fluxo') {
    let novos = 0, ja = 0;
    for (let i = 0; i < d.lancamentos.length && !dry; i += 500) {
      const r = await chamar('POST', '/fluxo-caixa', { lancamentos: d.lancamentos.slice(i, i + 500) });
      novos += r.novos; ja += r.jaExistiam;
    }
    console.log(`${f}: fluxo — ${dry ? d.lancamentos.length + ' lançamento(s) a importar' : `${novos} novos · ${ja} já existiam`}`);
  } else console.log(`${f}: tipo desconhecido`);
}
if (!viaApi) await (await (await import('../src/db.js')).getPool()).end();
