# Implementation plan — EP02 Random Call

**Por quê:** parear duas pessoas ao acaso em vídeo, rápido, barato e com qualidade.  
**Telas:** [`wireframe`](../docs/wireframes/completo.html)#ep02 — F01 permissão · F02 chamada · F03 pareado · F04 mensagem · F05 menu `+`  
**Escala:** 10 mil pessoas online ao mesmo tempo.  
**Base:** [EP01](EP-01-conta-simplificada.md) (sessão, JWT, `Account`, `ObjectStorage`).  
**Fora:** gravação, histórico de chat, foto no chat (ep06f02), seguir/Direct, filtros pagos, moderação completa (EP26), idade (EP32).  
**Documento único:** [`clozzy-ep02.html`](../docs/ep02/clozzy-ep02.html).

## Requisitos negociais

- **Permissão só se ainda não liberou.** A caixa “libere câmera e microfone” só aparece se a pessoa ainda não permitiu câmera e microfone. Se já tiver liberado neste navegador, a caixa não aparece de novo. Ela só volta quando a permissão falta ou foi recusada.
- **Conta sem encerrar a chamada (RN-11).** Abrir Conta / Configurações com chamada ativa não fecha socket, peer, tracks nem chat. Conta fica overlay sobre o host da chamada. Encerrar só com stop, skip, denúncia, fim do par ou logout / desativar / excluir. Voltar à `/` restaura a UI full sem novo `queue.join` se o match ainda existe. Sem chamada ativa, Conta segue o EP01.
- **Aumentar a própria câmera (RN-12).** Toque no PiP “você” aumenta o quadro local. Novo toque devolve o tamanho normal. O vídeo enviado ao par não muda. Posição e tamanho ampliado ficam só na memória da visita.

### Conta durante a chamada — decisão

- Host: `CallHost` (ou equivalente) acima das rotas `/conta*` no `AppShell`.
- Motivo: o cleanup de `mount()` não pode rodar só porque a UI de Conta montou.
- Com Conta aberta e match: badge ou mini PiP com volta à `/`.
- API: sem endpoint nem evento Socket novos.
- Aceite: navegar para Conta não chama `signaling.close`; áudio não corta.
- Rollback web: `CALL_PERSIST_UNDER_ACCOUNT=false` e árvore que desmonta a chamada ao abrir Conta.

## Decisão

| Parte | Escolha | Motivo |
|-------|---------|--------|
| Vídeo/áudio | **WebRTC P2P** (1 a 1) | Mídia não passa pela nossa API |
| Fallback de rede | **STUN + TURN com coturn na Contabo** | Tudo no mesmo VPS, sem serviço externo nem cobrança por GB. Ele fica na França (~195 ms): chamada via relay tem mais atraso |
| Sinalização | **Socket.IO** (só websocket) no NestJS atual | Reconexão e ack prontos |
| Pareamento | **Fila em memória** no processo da API | Mais rápido e sem custo; atômico (Node é single-thread) |
| Chat | **RTCDataChannel** | Efêmero, custo zero (o servidor não vê o texto) |
| Banco | PostgreSQL: só denúncias | Fila e chamada são descartáveis |

**Não usar agora:** SFU (LiveKit, mediasoup) e SDK pago de vídeo (custo por minuto, sem ganho em 1 a 1). **Redis** só com 2+ instâncias da API: troca o adaptador de `MatchQueue` (script Lua).

```mermaid
flowchart LR
  A[Web A] <-->|"Socket.IO · fila e SDP/ICE"| API[API NestJS]
  B[Web B] <-->|Socket.IO| API
  A ---|"vídeo · áudio · chat (P2P)"| B
  A -.->|só se P2P falhar| T[coturn na Contabo] -.-> B
  API --> PG[(PostgreSQL)]
```

## Escala (10 mil simultâneos)

Estimativa com troca de par a cada 30 s, a confirmar em teste de carga.

| Item | Pico |
|------|------|
| Conexões abertas | 10 mil |
| `queue.join` | ~330/s |
| Pares formados | ~170/s |
| Mensagens de sinalização (~25 por par) | ~4 mil/s |

**Uma instância da API atende** (Contabo `185.250.37.82`: VDS 24 GB, 6 vCPU, na França). Sem Redis, NATS ou gateways separados.

| Ajuste | Valor |
|--------|-------|
| nginx `worker_processes` × `worker_connections` | ≥ 40 mil (cada socket usa 2) |
| `worker_rlimit_nofile` e `ulimit -n` | 65535 |
| nginx `proxy_read_timeout` | maior que o ping do Socket.IO |
| Reconexão do cliente | atraso aleatório de até 10 s |
| `excluded` e sessão | carregados uma vez, na conexão |
| Alerta | atraso do event loop p99 > 50 ms · CPU > 70 % |

## Algoritmo

Fila única FIFO (`Map<accountId, Waiter>`). Examina no máximo os 50 mais antigos.

| Regra | Valor |
|-------|-------|
| Nunca parear | a própria conta · quem denunciou ou foi denunciado |
| Mesma região (UF por IP) | preferida; qualquer região após 2 s de espera |
| Par repetido | evitado por 10 min; liberado após 10 s de espera |
| Reprocessar a fila | a cada 500 ms |
| Conta em duas abas | a conexão nova derruba a antiga |

```ts
join(w) {
  this.queue.delete(w.id)                 // mesma conta nunca fica duas vezes
  const p = this.pick(w, Date.now())
  if (!p) return void this.queue.set(w.id, w)
  this.queue.delete(p.id)
  this.match(p, w)                        // p (mais antigo) cria a offer
}

pick(w, now) {
  let fallback
  for (const c of take(this.queue.values(), 50)) {
    if (c.id === w.id || w.excluded.has(c.id)) continue
    const waited = now - Math.min(w.since, c.since)
    if (this.metRecently(w, c) && waited < 10_000) continue
    if (c.region === w.region) return c
    if (waited >= 2_000) fallback ??= c
  }
  return fallback
}

tick() {                                  // quem já espera passa a aceitar regras relaxadas
  for (const w of [...this.queue.values()]) {
    if (!this.queue.has(w.id)) continue   // já pareado neste ciclo
    const p = this.pick(w, Date.now())
    if (p) { this.queue.delete(w.id); this.queue.delete(p.id); this.match(w, p) }
  }
}
```

`leave(id)` em `queue.leave`, `call.stop` e na desconexão; o `tick` também apaga pares recentes com mais de 10 min.

**Obrigatório:** nenhum `await` entre `pick` e `delete` (é o que impede par duplicado). Carregar `excluded` do PG **antes** do `join`.

## Contrato

Handshake: JWT em `auth.token` (nunca na URL), validado como no REST. Todo evento de chamada leva `matchId`; o que for de match antigo é ignorado.

| Direção | Evento | Dados |
|---------|--------|-------|
| C → S | `queue.join` (ack com erro) · `queue.leave` | — |
| S → C | `match.found` | `matchId`, `role` (offer/answer), `peer {name, city?, avatarUrl?}`, `iceServers` |
| C ↔ S | `signal` | `matchId`, `description` ou `candidate` (≤ 16 KB) |
| C → S | `call.connected` | `matchId`, `relay` (métrica) |
| C → S | `call.skip` · `call.stop` | `matchId` |
| S → C | `match.ended` | `matchId`, `reason`: skipped · stopped · reported · timeout · disconnected |
| REST | `POST /v1/random-call/reports` | `matchId`, `reason`, `frame?` (captura do vídeo remoto) → `201` |
| REST | `GET /v1/random-call/reports` | → `200` com `id`, `createdAt`, `displayName?`, `photoUrl?` (só as próprias) |
| REST | `DELETE /v1/random-call/reports/{id}` | → `204`; apaga a linha e a foto |

- **Pular:** encerra para os dois; cada cliente envia `queue.join`. **Stop:** quem parou fica parado; o outro volta à fila.
- **Sem conexão em 8 s:** `timeout`, ambos voltam à fila.
- **Queda:** `restartIce` após 3 s em `disconnected`; socket fora por 5 s encerra.
- **Denúncia:** aceita até 10 min após o match, só de participante; encerra e exclui o par.
- **Remoção:** só pelo autor; sem outra denúncia entre os dois, o par volta a ser possível.
- **Limites:** 30 `queue.join`/min por conta; credencial TURN com validade de 1 h.

## Rápido e com qualidade

| Técnica | Efeito |
|---------|--------|
| Abrir socket e gerar credencial ICE ao entrar na tela | Nada disso atrasa o match |
| `getUserMedia` uma vez; manter o stream entre pulos | Pulo sem reabrir a câmera |
| `switchCamera` + `RTCRtpSender.replaceTrack` | Frente ↔ traseira sem renegociar SDP |
| `RTCPeerConnection` nova por match + trickle ICE (guardar candidatos que chegam antes da descrição) | Conecta cedo e sem estado sujo |
| 480p · 24 fps · `maxBitrate` 600 kbps | Estável no 4G e custo previsível |
| Aba oculta por 10 s sai da fila | Sem par "fantasma" |

**Metas (p95):** match < 500 ms com alguém na fila · vídeo conectado < 3 s · falha de conexão < 3 %.

## Banda (TURN)

Sem cobrança por GB. O limite é a porta do VPS (250 Mbit/s no [VDS de 24 GB](https://contabo.com/en-us/vds-sc/), confirmar no painel) e o uso justo da Contabo. Cada chamada via relay sai a ~1,3 Mbps, ou 0,58 GB por hora (teto).

| Cenário | `all` (relay estimado em 15 %) | `relay` (tudo via TURN) |
|---------|--------------------------------|-------------------------|
| **Cabe na porta** (70 % de uso) | **~1,8 mil online** | **~270 online** |
| Pico com 10 mil online (5 mil chamadas) | ~1 Gbps | ~6,5 Gbps |
| Mês com média de 3 mil online | ~95 TB | ~635 TB |
| Mês com 10 mil o tempo todo | ~320 TB | ~2,1 mil TB |

**10 mil online não cabem nesta porta.** Antes disso: porta maior ou mais servidores Contabo com coturn (o `IceService` passa a listar vários).

⚠️ **Decidir antes de abrir ao público:** em P2P um usuário consegue ver o **IP** do outro. `RANDOM_CALL_ICE_POLICY=all|relay` controla; começar com `all` em homologação. Com `relay`, todo vídeo passa pela França e usa ~6,7× mais banda.

## coturn

No mesmo VPS (`185.250.37.82`), em `deploy/turnserver.conf`:

```ini
listening-ip=185.250.37.82
relay-ip=185.250.37.82
listening-port=3478
tls-listening-port=5349
realm=clozzy.laerciogermano.com
cert=/etc/letsencrypt/live/clozzy.laerciogermano.com/fullchain.pem
pkey=/etc/letsencrypt/live/clozzy.laerciogermano.com/privkey.pem
use-auth-secret
static-auth-secret=<TURN_SECRET>
min-port=49152
max-port=65535
fingerprint
no-cli
no-tcp-relay
no-multicast-peers
user-quota=4
max-bps=125000
# o relay nunca alcança a rede interna do VPS (Postgres, MinIO, Docker)
denied-peer-ip=0.0.0.0-0.255.255.255
denied-peer-ip=10.0.0.0-10.255.255.255
denied-peer-ip=100.64.0.0-100.127.255.255
denied-peer-ip=127.0.0.0-127.255.255.255
denied-peer-ip=169.254.0.0-169.254.255.255
denied-peer-ip=172.16.0.0-172.31.255.255
denied-peer-ip=192.168.0.0-192.168.255.255
```

| Item | Regra |
|------|-------|
| Firewall | 3478 UDP e TCP · 5349 TCP · 49152–65535 UDP |
| Certificado | legível pelo usuário do coturn; reiniciar o serviço após a renovação |
| Credencial | `username` = `<expira_em>:<accountId>` · `credential` = base64 de HMAC-SHA1(`TURN_SECRET`, `username`) |
| `iceServers` | `stun:` e `turn:` na 3478 (UDP e TCP) · `turns:` na 5349 |

## Componentes

**API** — `api/src/random-call/`

| Componente | Faz |
|------------|-----|
| `RandomCallGateway` | autentica, limita, repassa eventos |
| `MatchmakingService` | fila e algoritmo (puro, sem I/O) |
| `MatchRegistry` | matches ativos e recentes, timeouts |
| `IceService` | STUN + credencial TURN efêmera do coturn, sem chamada externa (porta trocável) |
| `ReportsController` / `ReportsService` | denúncia, lista, remoção, captura no MinIO, lista de exclusão |

Tabela `random_call_reports`: `public_id`, `match_id`, `reporter_id`, `reported_id`, `reason`, `evidence_key?`, `created_at`; índices em `reporter_id` e `reported_id`.

**Web** — `web/src/features/random-call/`

| Componente | Faz |
|------------|-----|
| `CallHost` | segura machine / mídia acima de `/conta*` (RN-11) |
| `CallMiniBadge` | atalho “em chamada” → `/` com Conta aberta |
| `useRandomCall` | estados: `permission → idle → waiting → connecting → connected` |
| `useLocalMedia` | permissão, stream, erro/negado |
| `signaling.ts` · `peer.ts` | socket · `RTCPeerConnection` + DataChannel |
| `RandomCallScreen` | compõe a tela (rota de entrada) |
| `PermissionCard` | F01 |
| `VideoStage` · `SelfPip` | remoto em altura máxima · PiP arrastável |
| `CallHeader` · `CallControls` | perfil, denunciar · pular, stop, começar |
| `SessionChat` | mensagens sobre o vídeo (texto puro, ≤ 500) |
| `PlusMenu` | F05 (só celular) |
| `CallMenu` | menu oculto do computador (RN-17) |
| `ReportsScreen` · `ReportsView` | F07 · Denunciados |

```text
+ api/src/random-call/      module · gateway · matchmaking.service · match-registry · ice.service
                            reports.controller · reports.service · report.entity · dto/
+ api/src/database/migrations/  random_call_reports
+ api/test/bdd/             ep-02.e2e-spec.ts
+ web/src/features/random-call/  CallHost · CallMiniBadge · (componentes acima + testes)
+ web/e2e/                  ep-02-random-call.spec.ts
+ deploy/turnserver.conf    coturn
~ app.module · routes · AppShell · deploy/nginx-clozzy.conf (proxy /socket.io com Upgrade)
```

Dependências novas: `@nestjs/websockets`, `@nestjs/platform-socket.io`, `socket.io`, `socket.io-client`.

## Chamada

```mermaid
sequenceDiagram
  participant A
  participant S as API
  participant B
  A->>S: queue.join
  B->>S: queue.join
  S-->>A: match.found (offer)
  S-->>B: match.found (answer)
  A->>B: offer, answer e ICE via S (signal)
  A->>S: call.connected
  B->>S: call.connected
  Note over A,B: vídeo + DataChannel direto
  A->>S: call.skip
  S-->>B: match.ended (skipped)
```

## Ordem de execução

| # | Entrega | Aceite |
|---|---------|--------|
| 1 | `MatchmakingService` (TDD, relógio injetado) | regras da tabela; 15 000 entradas sem conta repetida |
| 2 | Gateway + registry + ICE | 2 clientes de teste pareiam e trocam sinal |
| 3 | Web: permissão + P2P | dois navegadores em vídeo |
| 4 | Pular, stop, timeouts, queda, chat | BDDs abaixo |
| 5 | Denúncia | grava e nunca mais pareia os dois |
| 6 | Deploy em homologação (HTTPS, WSS, coturn) + métricas no log | metas p95 medidas em 4G e Wi-Fi |
| 7 | Teste de carga (script com `socket.io-client`) | 15 mil conexões e 500 joins/s por 30 min, metas mantidas |
| 8 | Conta sem encerrar (RN-11): `CallHost` + overlay | Conta aberta não chama `signaling.close`; UI full volta sem rejoin |

## BDDs

1. Dois na fila → um recebe `offer`, outro `answer`, mesmo `matchId`.
2. Câmera negada → não entra na fila; mostra como liberar.
3. A pula → B recebe `match.ended` e os dois voltam a parear.
4. Só os dois que acabaram de se ver na fila → pareiam de novo após 10 s.
5. A denuncia B → chamada encerra; nunca mais são pareados.
6. Conexão não completa em 8 s → ambos voltam à fila.
7. `signal` de quem não está no match → ignorado.
8. Permissão só se ainda não liberou: câmera e microfone já liberados ao abrir o Random Call → a caixa não aparece.
9. Match ativo → Conta → socket/peer seguem; voltar à `/` sem novo `queue.join`.

## Como utilizar

```bash
# api/.env
RANDOM_CALL_ENABLED=true
RANDOM_CALL_ICE_POLICY=all
TURN_HOST=clozzy.laerciogermano.com
TURN_SECRET=…            # igual ao static-auth-secret; só no servidor
```

```ts
const { state, peer, remoteStream, messages, start, skip, stop, send, report } = useRandomCall()
```

## Riscos

| Risco | Tratamento |
|-------|------------|
| Menor ou nudez em vídeo ao vivo | **Não abrir ao público sem EP32** e sem fila de análise das denúncias |
| Pouca gente online | tela de espera com stop; medir tempo de fila |
| API reinicia | fila é perdida; clientes reconectam e reentram |
| API única cai | reinício automático; reconexão espalhada |
| VPS na França | medir atraso e falha das chamadas via relay em 4G, a partir do Brasil |
| Porta do VPS satura | alerta em 70 % da banda; `max-bps` por sessão |
| Rede que só libera a 443 (ocupada pelo nginx) | sem relay nela; medir em `falha de conexão` |
| Passar da capacidade medida | separar gateways e matcher (NATS ou Redis) |
| EP01 sem integração web (TSK-016) | concluir antes do passo 3 |

**Pronto quando:** BDDs verdes, metas p95 atingidas em homologação e no teste de carga e decisão de IP (`all`/`relay`) tomada.

## Rollback

`RANDOM_CALL_ENABLED=false` (a API recusa a fila e a web esconde a entrada). Remover o plano: apagar este arquivo e a linha no [índice](README.md).
