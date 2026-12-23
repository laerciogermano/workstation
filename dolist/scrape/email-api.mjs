// API de envio de e-mails do painel. A chave SMTP vem da tela a cada chamada e fica só em memória.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const LOCAL = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
const EMAIL = /^[^\s@<>,;]+@[^\s@<>,;]+\.[a-z]{2,}$/i;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const job = {rodando: false, total: 0, enviados: 0, falhas: 0, pulados: 0, log: [], parar: false};

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const preencher = (txt, d, html) => txt.replace(/\{\{\s*(nome|cidade|uf|email)\s*\}\}/gi, (_, k) => {
  const v = String(d[k.toLowerCase()] || '');
  return html ? esc(v) : v;
});
const paraHtml = corpo => /<[a-z][\s\S]*>/i.test(corpo) ? corpo : corpo.replace(/\n/g, '<br>\n');
const paraTexto = html => html.replace(/<(style|title)[\s\S]*?<\/\1>|<!--[\s\S]*?-->/gi, '')
  .replace(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, '$2 ($1)')
  .replace(/<br\s*\/?>\n?|<\/(p|tr|h\d|div)>/gi, '\n').replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#10003;/g, '✓').replace(/&#8594;/g, '→').replace(/&amp;/g, '&').replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n\n').trim();

/** Problemas que impedem o envio: campos [entre colchetes] esquecidos ou variáveis sem valor. */
function pendencias(assunto, corpo, lista) {
  const visivel = (assunto + '\n' + corpo).replace(/<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/gi, '');
  const erros = [];
  const soltos = [...new Set(visivel.match(/\[[^\]\n<>]{3,}\]/g) || [])];
  if (soltos.length) erros.push('Preencha no texto: ' + soltos.join(', '));
  const usadas = [...new Set([...visivel.matchAll(/\{\{\s*([^}]*?)\s*\}\}/g)].map(m => m[1].toLowerCase()))];
  for (const k of usadas) {
    if (!['nome', 'cidade', 'uf', 'email'].includes(k)) { erros.push(`Variável desconhecida: {{${k}}}`); continue; }
    const n = lista.filter(d => !d[k]).length;
    if (n) erros.push(`${n} destinatário(s) sem "${k}" para preencher {{${k}}}`);
  }
  return erros;
}

async function transporte(smtp = {}) {
  let nodemailer;
  try { nodemailer = (await import('nodemailer')).default; }
  catch { throw new Error('Falta instalar o nodemailer: rode "npm install" na pasta dolist'); }
  const {host, porta, login, chave} = smtp;
  if (!host || !porta || !login || !chave) throw new Error('Configure servidor, porta, login e chave SMTP');
  return nodemailer.createTransport({
    host, port: +porta, secure: +porta === 465, requireTLS: +porta !== 465,
    auth: {user: login, pass: chave}, connectionTimeout: 15000, greetingTimeout: 15000, socketTimeout: 30000,
  });
}

function jaEnviados(arquivo, assunto) {
  const s = new Set();
  if (!fs.existsSync(arquivo)) return s;
  for (const l of fs.readFileSync(arquivo, 'utf8').split('\n')) {
    try { const r = JSON.parse(l); if (r.ok && !r.teste && r.assunto === assunto) s.add(r.to); } catch {}
  }
  return s;
}

async function disparar(t, p, lista, arquivo) {
  let seguidas = 0;
  for (let i = 0; i < lista.length && !job.parar; i++) {
    const d = lista[i];
    const html = paraHtml(preencher(p.corpo, d, true));
    const reg = {at: new Date().toISOString(), to: d.email, assunto: p.assunto, teste: !!p.teste};
    // pixel de abertura: um código por envio, que não revela o e-mail na URL
    let corpo = html;
    if (p.base) {
      reg.id = crypto.randomBytes(16).toString('hex');
      const pixel = `<img src="${p.base}/o/${reg.id}.gif" width="1" height="1" alt="" style="display:block;border:0;width:1px;height:1px">`;
      corpo = html.includes('</body>') ? html.replace('</body>', () => pixel + '</body>') : html + pixel;
    }
    try {
      await t.sendMail({
        from: {name: p.de.nome || '', address: p.de.email},
        replyTo: p.responderPara || undefined,
        to: d.email,
        subject: preencher(p.assunto, d, false),
        html: corpo, text: paraTexto(html),
        headers: {'List-Unsubscribe': `<mailto:${p.responderPara || p.de.email}?subject=sair>`},
      });
      reg.ok = true; job.enviados++; seguidas = 0;
    } catch (e) {
      reg.ok = false; reg.erro = e.message; job.falhas++; seguidas++;
    }
    fs.appendFileSync(arquivo, JSON.stringify(reg) + '\n', {mode: 0o600});
    job.log.push(`${reg.ok ? '✓' : '✗'} ${d.email}${reg.ok ? '' : ' — ' + reg.erro}`);
    job.log = job.log.slice(-200);
    if (seguidas >= 5) { job.log.push('Parei: 5 falhas seguidas (confira chave, remetente e limite diário).'); break; }
    if (i < lista.length - 1) for (let s = 0; s < p.intervalo * 10 && !job.parar; s++) await sleep(100);
  }
  if (job.parar) job.log.push('Envio interrompido.');
  job.rodando = false;
  t.close();
}

// histórico fora da pasta servida: tem os e-mails de quem recebeu
const DADOS = process.env.DOLIST_DATA || path.join(os.homedir(), '.dolist');

async function enviar(p) {
  if (job.rodando) throw new Error('Já existe um envio em andamento');
  if (!EMAIL.test(p.de?.email || '')) throw new Error('Informe o e-mail do remetente');
  if (!p.assunto?.trim() || !p.corpo?.trim()) throw new Error('Informe assunto e corpo');
  p.intervalo = Math.max(1, Number(p.intervalo) || 5);
  const vistos = new Set();
  let lista = (Array.isArray(p.destinatarios) ? p.destinatarios : [])
    .map(d => ({...d, email: String(d.email || '').trim().toLowerCase()}))
    .filter(d => EMAIL.test(d.email) && !vistos.has(d.email) && vistos.add(d.email));
  if (!lista.length) throw new Error('Nenhum destinatário válido');
  const erros = pendencias(p.assunto, p.corpo, lista);
  if (erros.length) throw new Error(erros.join(' · '));
  fs.mkdirSync(DADOS, {recursive: true, mode: 0o700});
  const arquivo = path.join(DADOS, 'envios.jsonl');
  const feitos = p.teste || p.reenviar ? new Set() : jaEnviados(arquivo, p.assunto);
  const pulados = lista.filter(d => feitos.has(d.email)).length;
  lista = lista.filter(d => !feitos.has(d.email));
  if (!lista.length) throw new Error('Todos já receberam este assunto. Marque "reenviar" para mandar de novo.');
  // reserva o envio antes do primeiro await, para dois cliques não dispararem em dobro
  Object.assign(job, {rodando: true, parar: false, total: lista.length, enviados: 0, falhas: 0, pulados, log: []});
  try {
    const t = await transporte(p.smtp);
    await t.verify();
    disparar(t, p, lista, arquivo).catch(e => { job.log.push('Erro: ' + e.message); job.rodando = false; });
  } catch (e) { job.rodando = false; throw e; }
  return {total: lista.length, pulados};
}

const GIF = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');

function linhas(nome) {
  const arquivo = path.join(DADOS, nome);
  if (!fs.existsSync(arquivo)) return [];
  return fs.readFileSync(arquivo, 'utf8').split('\n').flatMap(l => { try { return [JSON.parse(l)]; } catch { return []; } });
}

/** GET /o/<id>.gif: sem senha (quem chama é o leitor de e-mail); só grava códigos de envios reais. */
export function handleAbertura(req, res, pathname) {
  const id = pathname.match(/^\/o\/([a-f0-9]{32})\.gif$/)?.[1];
  try {
    if (id && linhas('envios.jsonl').some(r => r.id === id) && linhas('aberturas.jsonl').filter(a => a.id === id).length < 50) {
      const reg = {at: new Date().toISOString(), id, agente: String(req.headers['user-agent'] || '').slice(0, 200)};
      fs.appendFileSync(path.join(DADOS, 'aberturas.jsonl'), JSON.stringify(reg) + '\n', {mode: 0o600});
    }
  } catch (e) { console.error('abertura:', e.message); }
  res.writeHead(200, {'content-type': 'image/gif', 'content-length': GIF.length, 'cache-control': 'no-store, private'});
  res.end(GIF);
}

/** Última tentativa (fora testes) por endereço. */
function historico() {
  const h = {}, abertos = new Map();
  for (const a of linhas('aberturas.jsonl')) if (!abertos.has(a.id)) abertos.set(a.id, a.at);
  for (const r of linhas('envios.jsonl')) {
    if (!r.teste) h[r.to] = {ok: r.ok, at: r.at, assunto: r.assunto, erro: r.erro, rastreado: !!r.id, abriu: abertos.get(r.id)};
  }
  return h;
}

/** Senha para usar o envio pela internet: variável ENVIO_SENHA ou arquivo ~/.dolist/senha. */
function senha() {
  if (process.env.ENVIO_SENHA) return process.env.ENVIO_SENHA;
  try { return fs.readFileSync(path.join(DADOS, 'senha'), 'utf8').trim(); } catch { return ''; }
}
const hash = s => crypto.createHash('sha256').update(s).digest();

async function corpoJson(req) {
  let s = '';
  for await (const c of req) { s += c; if (s.length > 5e6) throw new Error('Requisição grande demais'); }
  return JSON.parse(s || '{}');
}

export async function handleApi(req, res, pathname) {
  const responder = (code, obj) => { res.writeHead(code, {'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store'}); res.end(JSON.stringify(obj)); };
  // Sem senha só a própria máquina envia; de fora (no Contabo a porta é aberta) exige o cabeçalho x-senha.
  const local = LOCAL.has(req.socket.remoteAddress) && /^(127\.0\.0\.1|localhost)(:\d+)?$/.test(req.headers.host || '');
  if (!local) {
    const certa = senha();
    if (!certa) return responder(403, {erro: 'Envio liberado só via http://127.0.0.1 (ou defina uma senha em ~/.dolist/senha).'});
    if (!crypto.timingSafeEqual(hash(String(req.headers['x-senha'] || '')), hash(certa))) {
      await sleep(1000);
      return responder(401, {erro: 'Informe a senha do painel.'});
    }
  }
  try {
    if (req.method === 'GET' && pathname === '/api/status') return responder(200, job);
    if (req.method === 'GET' && pathname === '/api/historico') return responder(200, historico());
    if (req.method !== 'POST' || !(req.headers['content-type'] || '').startsWith('application/json')) return responder(404, {erro: 'não encontrado'});
    const body = await corpoJson(req);
    if (pathname === '/api/testar') { const t = await transporte(body.smtp); await t.verify(); t.close(); return responder(200, {ok: true}); }
    if (pathname === '/api/enviar') {
      // o pixel precisa de endereço público; enviando pelo 127.0.0.1 não há rastreio
      body.base = process.env.DOLIST_URL || (local ? '' : `http://${req.headers.host}`);
      return responder(200, await enviar(body));
    }
    if (pathname === '/api/parar') { job.parar = true; return responder(200, {ok: true}); }
    responder(404, {erro: 'não encontrado'});
  } catch (e) { responder(400, {erro: e.message}); }
}
