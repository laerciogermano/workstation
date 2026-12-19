import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export const PROCESSOS_HTML_MAX = 2 * 1024 * 1024;

export function validarHtmlProcessos(html) {
  const t = String(html || '');
  if (t.trim().length < 200) {
    throw Object.assign(new Error('HTML curto demais'), { status: 400 });
  }
  if (Buffer.byteLength(t, 'utf8') > PROCESSOS_HTML_MAX) {
    throw Object.assign(new Error('HTML maior que 2 MB'), { status: 400 });
  }
  if (!/<html[\s>]/i.test(t) || !/<\/html>/i.test(t)) {
    throw Object.assign(new Error('o arquivo precisa ser um HTML completo'), { status: 400 });
  }
  return t;
}

/** Grava processos.html e guarda a versão anterior em .processos-backups/. */
export async function gravarProcessosHtml(root, html) {
  const dest = join(root, 'processos.html');
  const bakDir = join(root, '.processos-backups');
  await mkdir(bakDir, { recursive: true });
  const ts = new Date().toISOString().replace(/[:.]/g, '-');
  const backup = `processos-${ts}.html`;
  try {
    await copyFile(dest, join(bakDir, backup));
  } catch (err) {
    if (err?.code !== 'ENOENT') throw err;
  }
  await writeFile(dest, html, 'utf8');
  return { ok: true, bytes: Buffer.byteLength(html, 'utf8'), backup };
}
