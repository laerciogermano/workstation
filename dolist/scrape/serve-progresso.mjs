#!/usr/bin/env node
// Serve index.html, painel.html, envio.html + resultados/ na porta 8787 (HTTP simples) e a API de e-mail em /api/.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {handleApi, handleAbertura} from './email-api.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = +(process.env.PORT || 8787);
const BIND = process.env.BIND || '127.0.0.1';
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
};

// Só o que as telas leem; o resto (perfil do Chrome, deploy, código) não é servido.
const PUBLICO = /^\/((email\/)?[^/]+\.html|(resultados\/)?[^/]+\.csv|resultados\/(progresso\.json|lojas\.jsonl|cidades_concluidas\.txt))$/;

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
  let rel = decodeURIComponent(u.pathname);
  if (rel.startsWith('/api/')) return handleApi(req, res, rel);
  if (rel.startsWith('/o/')) return handleAbertura(req, res, rel);
  if (rel === '/') rel = '/index.html';
  const file = path.normalize(path.join(ROOT, rel));
  if (!PUBLICO.test(rel) || !file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404); res.end('not found'); return;
  }
  const ext = path.extname(file);
  res.writeHead(200, {
    'content-type': MIME[ext] || 'application/octet-stream',
    'cache-control': 'no-store',
  });
  fs.createReadStream(file).pipe(res);
});
server.listen(PORT, BIND, () => console.log(`progresso http://${BIND}:${PORT}/`));
