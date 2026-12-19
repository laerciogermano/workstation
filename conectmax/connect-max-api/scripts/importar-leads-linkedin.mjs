#!/usr/bin/env node
/**
 * Sobe leads a partir das exportações LinkedIn das contas de vendedor e dos
 * contatos da Conect (cliente/pedido/orçamento). Idempotente via POST /leads/importar.
 *
 *   API_URL=https://connect-max-api.laerciogermano.com API_KEY=… \
 *     node scripts/importar-leads-linkedin.mjs [--dry-run] [--piloto]
 *
 * Fontes LinkedIn (Connections.csv): Bruno gmail, Bruno hotmail, Marcello ABW.
 * Conta `conectado` = essa conta pode mandar mensagem.
 * Conect: não há URL linkedin.com na réplica; cruza comprador quando o nome
 * normalizado da empresa é igual ao da conexão.
 *
 * Caminho inverso: DELETE FROM fornetech.lead_linkedin_conta; DELETE FROM fornetech.lead;
 */
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';

const DRY = process.argv.includes('--dry-run');
const PILOTO = process.argv.includes('--piloto');
const API = (process.env.API_URL || 'https://connect-max-api.laerciogermano.com').replace(/\/$/, '');
const KEY = process.env.API_KEY;
if (!KEY && !DRY) {
  console.error('defina API_KEY');
  process.exit(1);
}

const EXPORTS = [
  {
    conta: 'bruno-gmail',
    nome: 'Bruno Toyomoto',
    email: 'bruno.toyo13@gmail.com',
    perfil: 'https://www.linkedin.com/in/bruno-toyomoto-93a2561b6',
    dir: join(homedir(), 'Downloads/linkedin-exports/unpacked/Complete_LinkedInDataExport_10-23-2026'),
  },
  {
    conta: 'bruno-hotmail',
    nome: 'Bruno Toyomoto',
    email: 'bruno.toyo13@hotmail.com',
    perfil: 'https://www.linkedin.com/in/bruno-toyomoto-923870410',
    dir: join(homedir(), 'Downloads/linkedin-exports/unpacked/Complete_LinkedInDataExport_10-24-2026'),
  },
  {
    conta: 'marcello-abw',
    nome: 'Marcello Biembengut',
    email: 'abwproducoes@gmail.com',
    perfil: 'https://www.linkedin.com/in/marcello-biembengut-694225238',
    dir: join(homedir(), 'Downloads/linkedin-exports/unpacked/Basic_LinkedInDataExport_10-29-2026'),
  },
];

const CONECT_TSV = process.env.CONECT_CONTATOS || '/tmp/conect-leads/conect-contatos.tsv';

function parseCsv(texto) {
  const t = String(texto).replace(/^\uFEFF/, '');
  const linhas = [];
  let l = [], c = '', asp = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (asp) {
      if (ch === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else asp = false; }
      else c += ch;
    } else if (ch === '"') asp = true;
    else if (ch === ',') { l.push(c); c = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && t[i + 1] === '\n') i++;
      l.push(c); c = '';
      if (l.some((x) => x.trim())) linhas.push(l);
      l = [];
    } else c += ch;
  }
  l.push(c); if (l.some((x) => x.trim())) linhas.push(l);
  return linhas;
}

function connections(texto) {
  const linhas = parseCsv(texto);
  const hi = linhas.findIndex((r) => (r[0] || '').trim() === 'First Name');
  if (hi < 0) return [];
  const cols = linhas[hi];
  return linhas.slice(hi + 1).map((r) => Object.fromEntries(cols.map((h, i) => [h, r[i] ?? ''])));
}

function normEmp(s) {
  return String(s || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\b(ltda|sa|me|eireli|epp|e|de|da|do|das|dos|comercio|comercial|industria)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function telDigitos(v) {
  const d = String(v || '').replace(/\D/g, '');
  return d.length >= 8 ? d : '';
}

async function lerConect() {
  let tsv = '';
  try { tsv = await readFile(CONECT_TSV, 'utf8'); } catch { return { porEmp: new Map(), leads: [] }; }
  const porEmp = new Map();
  const leads = [];
  const visto = new Set();
  for (const line of tsv.split(/\n/)) {
    if (!line.trim()) continue;
    const [fonte, id, nome, email, telefone, whatsapp, empresa] = line.split('\t');
    const emp = (empresa || nome || '').trim();
    const chave = normEmp(emp);
    const rec = { fonte, id, nome: (nome || '').trim(), email: (email || '').trim(), telefone: (telefone || whatsapp || '').trim(), empresa: emp };
    if (chave) {
      if (!porEmp.has(chave)) porEmp.set(chave, rec);
      else {
        const at = porEmp.get(chave);
        if (!at.email && rec.email) at.email = rec.email;
        if (!at.telefone && rec.telefone) at.telefone = rec.telefone;
      }
    }
    const emailN = rec.email.toLowerCase();
    const telN = telDigitos(rec.telefone);
    if (!emailN && !telN) continue;
    const k = emailN || `tel:${telN}`;
    if (visto.has(k)) continue;
    visto.add(k);
    leads.push({
      nome: rec.nome || rec.empresa,
      empresa: rec.empresa || rec.nome,
      email: rec.email || undefined,
      telefone: rec.telefone || undefined,
      origem: 'conect',
      observacao: `Conect ${fonte} #${id}`,
    });
  }
  return { porEmp, leads };
}

async function postImport(leads, origem) {
  if (DRY) return { novos: leads.length, atualizados: 0, ignorados: 0, totalErros: 0, dry: true };
  const r = await fetch(`${API}/leads/importar`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-API-Key': KEY },
    body: JSON.stringify({ leads, origem }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error || r.statusText);
  return j;
}

async function enviarLotes(leads, origem) {
  const tot = { novos: 0, atualizados: 0, ignorados: 0, totalErros: 0 };
  for (let i = 0; i < leads.length; i += 400) {
    const lote = leads.slice(i, i + 400);
    const r = await postImport(lote, origem);
    tot.novos += r.novos || 0;
    tot.atualizados += r.atualizados || 0;
    tot.ignorados += r.ignorados || 0;
    tot.totalErros += r.totalErros || 0;
    console.log(`  ${origem} ${Math.min(i + lote.length, leads.length)}/${leads.length} +${r.novos} ~${r.atualizados} =${r.ignorados} err=${r.totalErros}`);
    if (r.erros?.length) console.log('   ', r.erros.slice(0, 3));
  }
  return tot;
}

const { porEmp, leads: conectLeads } = await lerConect();
const porUrl = new Map();

for (const ex of EXPORTS) {
  const csv = await readFile(join(ex.dir, 'Connections.csv'), 'utf8');
  const rows = connections(csv);
  console.log(ex.conta, 'conexoes', rows.length);
  for (const r of rows) {
    const url = (r.URL || '').trim();
    if (!url) continue;
    const nome = [r['First Name'], r['Last Name']].map((x) => (x || '').trim()).filter(Boolean).join(' ');
    const empresa = (r.Company || '').trim();
    const cruz = empresa ? porEmp.get(normEmp(empresa)) : null;
    const lead = porUrl.get(url.toLowerCase()) || {
      nome, empresa, cargo: (r.Position || '').trim(),
      email: (r['Email Address'] || '').trim() || undefined,
      linkedin: url,
      origem: 'linkedin',
      contas: [],
    };
    if (!lead.email && r['Email Address']) lead.email = r['Email Address'].trim();
    if (!lead.empresa && empresa) lead.empresa = empresa;
    if (!lead.cargo && r.Position) lead.cargo = r.Position.trim();
    if (cruz) {
      const bits = [`Comprador Conect: ${cruz.empresa || cruz.nome}`];
      if (cruz.email) bits.push(cruz.email);
      if (cruz.telefone) bits.push(cruz.telefone);
      lead.observacao = bits.join(' · ');
      if (!lead.email && cruz.email) lead.email = cruz.email;
      if (!lead.telefone && cruz.telefone) lead.telefone = cruz.telefone;
    }
    if (!lead.contas.some((c) => c.conta === ex.conta)) {
      lead.contas.push({
        conta: ex.conta, nome: ex.nome, email: ex.email, perfil: ex.perfil,
        status: 'conectado', conectadoEm: (r['Connected On'] || '').trim() || undefined,
      });
    }
    porUrl.set(url.toLowerCase(), lead);
  }
}

let liLeads = [...porUrl.values()];
if (PILOTO) liLeads = liLeads.slice(0, 1);
console.log('linkedin unicos', porUrl.size, PILOTO ? '(piloto 1)' : '');
console.log('conect leads', conectLeads.length, 'empresas', porEmp.size);
console.log('cruzados empresa', liLeads.filter((l) => l.observacao).length);

if (PILOTO) {
  console.log('piloto', JSON.stringify(liLeads[0], null, 2));
  const r = await enviarLotes(liLeads, 'linkedin');
  console.log(r);
  process.exit(0);
}

const r1 = await enviarLotes(liLeads, 'linkedin');
const r2 = DRY ? { novos: conectLeads.length } : await enviarLotes(conectLeads, 'conect');
console.log({ linkedin: r1, conect: r2 });
