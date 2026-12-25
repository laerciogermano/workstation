#!/usr/bin/env node
/**
 * Copia campanhas, envios e aberturas do e-mail marketing antigo
 * (Postgres `email_marketing`) para `fornetech.campanha*`, que a tela /processos lê.
 *
 *   node scripts/migrar-campanhas-email.mjs --dry-run
 *   node scripts/migrar-campanhas-email.mjs --id=1
 *   node scripts/migrar-campanhas-email.mjs
 *
 * Idempotente: `origem_email_id` guarda o id antigo; repetir não duplica.
 * Não dispara e-mail: campanha `sent` entra como `enviada`.
 *
 * Origem: DATABASE_URL em /srv/email-marketing/.env, ou EMAIL_MARKETING_DATABASE_URL.
 * Destino: DB_* da API.
 *
 * Antes: /campanhas nascia vazio. Rollback:
 *   DELETE FROM fornetech.campanha WHERE origem_email_id IS NOT NULL;
 */
import { readFile } from 'node:fs/promises';
import pg from 'pg';
import { getPool } from '../src/db.js';

const arg = (nome, def) => {
  const hit = process.argv.find((a) => a.startsWith(`--${nome}=`));
  return hit ? hit.slice(nome.length + 3) : def;
};
const DRY = process.argv.includes('--dry-run');
const SO_ID = Number(arg('id', 0)) || 0;

const STATUS_CAMP = { draft: 'rascunho', sending: 'enviando', sent: 'enviada' };
const STATUS_ENV = { pending: 'pendente', sending: 'enviando', sent: 'enviado', failed: 'falhou', skipped: 'pulado' };

async function urlOrigem() {
  if (process.env.EMAIL_MARKETING_DATABASE_URL) return process.env.EMAIL_MARKETING_DATABASE_URL;
  const txt = await readFile('/srv/email-marketing/.env', 'utf8');
  const linha = txt.split(/\r?\n/).find((l) => l.startsWith('DATABASE_URL='));
  if (!linha) throw new Error('DATABASE_URL ausente em /srv/email-marketing/.env');
  return linha.slice('DATABASE_URL='.length).trim();
}

const origem = new pg.Pool({ connectionString: await urlOrigem(), max: 2 });
const dest = await getPool();

await dest.query(`ALTER TABLE fornetech.campanha ADD COLUMN IF NOT EXISTS origem_email_id BIGINT`);
await dest.query(`CREATE UNIQUE INDEX IF NOT EXISTS idx_campanha_origem_email ON fornetech.campanha (origem_email_id)`);

const { rows: camps } = await origem.query(
  `SELECT id, name, subject, body_html, status, started_at, finished_at, created_at
     FROM email_marketing.campaigns
    WHERE ($1::bigint = 0 OR id = $1)
    ORDER BY id`,
  [SO_ID],
);
if (!camps.length) {
  console.error(SO_ID ? `campanha antiga ${SO_ID} não encontrada` : 'nenhuma campanha antiga');
  process.exit(1);
}

let novas = 0;
let puladas = 0;
let envios = 0;
for (const c of camps) {
  const ja = await dest.query(`SELECT id FROM fornetech.campanha WHERE origem_email_id=$1`, [c.id]);
  if (ja.rows[0]) {
    puladas++;
    continue;
  }
  const { rows: dels } = await origem.query(
    `SELECT public_id, email, name, status, attempts, last_error, sent_at, opened_at, open_count
       FROM email_marketing.deliveries WHERE campaign_id=$1 ORDER BY id`,
    [c.id],
  );
  console.log(`${c.id} ${c.name} · ${STATUS_CAMP[c.status] || c.status} · ${dels.length} dest · html ${String(c.body_html || '').length}`);
  if (DRY) {
    novas++;
    envios += dels.length;
    continue;
  }
  const tx = await dest.connect();
  try {
    await tx.query('BEGIN');
    const ins = await tx.query(
      `INSERT INTO fornetech.campanha (nome, assunto, html, filtro, status, iniciada_em, concluida_em, criado_em, origem_email_id)
       VALUES ($1,$2,$3,'{}'::jsonb,$4,$5,$6,$7,$8) RETURNING id`,
      [
        String(c.name).slice(0, 120),
        String(c.subject || '').slice(0, 200),
        c.body_html || '',
        STATUS_CAMP[c.status] || 'rascunho',
        c.started_at,
        c.finished_at,
        c.created_at,
        c.id,
      ],
    );
    const novoId = ins.rows[0].id;
    for (const d of dels) {
      const lead = await tx.query(`SELECT id FROM fornetech.lead WHERE email=$1 ORDER BY id LIMIT 1`, [d.email]);
      await tx.query(
        `INSERT INTO fornetech.campanha_envio
           (campanha_id, lead_id, token, email, nome, status, tentativas, erro, enviado_em, aberto_em, aberturas)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
         ON CONFLICT (campanha_id, email) DO NOTHING`,
        [
          novoId,
          lead.rows[0]?.id ?? null,
          d.public_id,
          d.email,
          d.name,
          STATUS_ENV[d.status] || 'enviado',
          d.attempts || 0,
          d.last_error,
          d.sent_at,
          d.opened_at,
          d.open_count || 0,
        ],
      );
      envios++;
    }
    await tx.query('COMMIT');
  } catch (err) {
    await tx.query('ROLLBACK');
    throw err;
  } finally {
    tx.release();
  }
  novas++;
}

console.log(`${DRY ? 'dry-run · ' : ''}novas ${novas} · já tinha ${puladas} · envios ${envios}`);
await origem.end();
await dest.end();
