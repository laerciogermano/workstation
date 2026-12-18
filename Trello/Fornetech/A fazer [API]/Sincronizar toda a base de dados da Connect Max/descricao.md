## Objetivo

Sincronizar **toda** a base da Connect Max (portal franqueado Campinas) para o Postgres, para a Fornetech ler os dados sem ir ao portal.

## Escopo

Funil e cadastros: franquia, vendedores, clientes, orçamentos, pedidos e itens, notas fiscais, contas a receber, faturamento, logística, transportadoras, produtos, boletos, chamados, notificações e detalhes por id.

Hoje o sync é parcial (`EXTRACT_LIMIT` 50 nas GETs da API; `sync-faltantes` só completa o que falta).

## Passos

- [ ] Rodar `portal-api/scripts/sync-campinas-postgres.mjs --franquia=9` (carga completa, sem `--delta` na primeira vez)
- [ ] Rodar `connect-max-api/scripts/sync-faltantes.mjs --dry-run` e depois sem a flag (sem teto de 50)
- [ ] Conferir `GET /db` e `X-Synced-At` nas listagens e detalhes
- [ ] Registrar o que ficou de fora (PDF de nota/boleto, Excel/PDF de faturamento)

## Critério de pronto

- [ ] Postgres com a base Campinas completa
- [ ] `GET /db/*` responde o mesmo contrato das GETs do portal, sem buraco de sync
