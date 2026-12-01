# Implementation plan — EP04 Detecção facial

- Objetivo: na chamada, se o rosto some, a câmera enviada fica preta.
- Base: EP02 Random Call (`useLocalMedia`, `SelfPip`, `createPeer`).
- Telas: [`wireframe`](../docs/wireframes/completo.html)#ep04-deteccao — F01 rosto · F02 sem rosto (preto) · F03 câmera off · F04 detector falhou (`ep04df01`–`ep04df04`).
- Fora: idade (EP32), moderação de conteúdo, blur de fundo, filtros pagos.
- Lado: só web. A API do EP02 não muda.

## Contexto

- O Clozzy é uma rede social.
- O Random Call (EP02) manda o vídeo local ao par por WebRTC.
- Sem controle de rosto, o quadro mostra o ambiente quando a pessoa sai da frente da câmera.
- Este épico detecta rosto no aparelho e apaga o vídeo quando o rosto não está presente.

## Objetivo

- Detectar presença de rosto no vídeo local durante a chamada.
- Sem rosto: o PiP local e a trilha enviada ao par ficam pretos.
- Com rosto de novo: o vídeo real volta sem reiniciar a chamada.
- A detecção roda no navegador. Nenhum quadro vai para a API.

## Escopo

- Entrada: `MediaStream` de vídeo do EP02.
- Saída: `MediaStream` de vídeo com gate (real ou preto) para PiP e `RTCPeerConnection`.
- Estados: `facePresent` · `faceUnknown` (detector ainda não pronto).
- Fora: áudio, fila, sinalização, denúncia, tema da chamada.

## Decisão

- Detector: `FaceDetector` nativo; se faltar, MediaPipe Face Detector WASM.
- Motivo do detector: sem servidor; nativo primeiro.
- Gate do vídeo: canvas + `captureStream` + `replaceTrack`.
- Motivo do gate: peer e PiP veem o mesmo frame.
- Preto: preencher o canvas com `#000000`.
- Cadência: ≤ 8 Hz.
- Histerese: ausência ≥ 300 ms → preto; presença ≥ 150 ms → vídeo.
- API: sem endpoint novo. Processamento só no cliente.
- MediaPipe fixo em `@mediapipe/tasks-vision` `0.10.35`. A linha 1.x envia métricas ao Google e contraria o RNF-01. Não atualize sem conferir.
- Antes da primeira leitura do detector, o vídeo real segue.

```mermaid
flowchart LR
  Cam[getUserMedia] --> Det[Face gate]
  Det -->|rosto| Real[trilha real]
  Det -->|sem rosto| Black[canvas preto]
  Real --> Pip[SelfPip]
  Black --> Pip
  Real --> Peer[RTCPeerConnection]
  Black --> Peer
```

## Requisitos funcionais

- **RF-01** Com câmera ligada e rosto na imagem, mostre e envie o vídeo real.
- **RF-02** Sem rosto por ≥ 300 ms, mostre e envie quadro preto.
- **RF-03** Com rosto de novo por ≥ 150 ms, volte ao vídeo real sem novo `getUserMedia`.
- **RF-04** Com câmera desligada pelo usuário (`isCameraOff`), mantenha o preto do EP02. Não rode o detector.
- **RF-05** O áudio não muda com a detecção.
- **RF-06** Se o detector falhar ao iniciar, mantenha o vídeo real e registre aviso no console. Não derrube a chamada.

## Requisitos não funcionais

- **RNF-01** A detecção não envia pixel, embedding nem metadado de rosto para a rede, além do vídeo WebRTC já previsto.
- **RNF-02** CPU do detector ≤ 15 % em aparelho médio (medir no lab).
- **RNF-03** Latência do gate (captura → decisão) ≤ 250 ms p95.
- **RNF-04** Carregue MediaPipe só se `FaceDetector` não existir (`import()` dinâmico).
- **RNF-05** Sirva WASM e modelos pelo próprio origin da web. Sem CDN de terceiro em produção.

## Ordem de execução

- 1 · `facePresence.ts` (TDD com quadro fixture) · aceite: `true` / `false` estável com histerese.
- 2 · `useFaceGatedStream` · aceite: troca real ↔ preto sem vazar a trilha crua ao peer.
- 3 · Ligar em `useRandomCall` / `SelfPip` · aceite: BDDs abaixo verdes.
- 4 · Fallback MediaPipe · aceite: Chrome sem `FaceDetector` e Safari do lab.
- 5 · Métrica de CPU no lab · aceite: RNF-02 e RNF-03 ok.

## BDDs

- Dado a câmera ligada e um rosto no quadro
  - Quando a detecção roda
  - Então o PiP e o peer recebem o vídeo real
- Dado a câmera ligada e nenhum rosto por 300 ms
  - Quando a detecção roda
  - Então o PiP e o peer recebem quadro preto
- Dado o vídeo preto por ausência de rosto
  - Quando o rosto volta por 150 ms
  - Então o vídeo real volta sem nova permissão de câmera
- Dado a câmera desligada pelo controle da chamada
  - Quando a detecção estaria ativa
  - Então o detector não roda e o quadro segue o preto do EP02
- Dado o detector indisponível
  - Quando a chamada inicia
  - Então o vídeo real segue e a chamada não encerra

## Como utilizar

```ts
import { useFaceGatedStream } from './useFaceGatedStream'

// stream = saída de useLocalMedia(); gated vai ao PiP e ao createPeer
const { gatedStream, facePresent } = useFaceGatedStream(stream, {
  enabled: !isCameraOff,
})
```

```ts
import { detectFacePresent } from './facePresence'

const present = await detectFacePresent(videoEl)
// → true | false
```

## Componentes

- `facePresence` — decide se há rosto no frame.
- `useFaceGatedStream` — monta canvas, aplica histerese, faz `replaceTrack`.
- `SelfPip` / peer — consomem só `gatedStream`.
- Sem módulo Nest novo.

## Árvore de arquivos

```text
clozzy/src/web/src/features/random-call/
├── facePresence.ts            +
├── facePresence.test.ts       +
├── useFaceGatedStream.ts      +
├── useFaceGatedStream.test.ts +
├── useRandomCall.ts           ~
├── SelfPip.tsx                ~
└── RandomCallScreen.tsx       ~
```

## Riscos

- `FaceDetector` ausente → fallback MediaPipe no próprio origin.
- Pisca com rosto de lado → histerese 300 / 150 ms; limiar do detector.
- CPU alta no mobile → cadência ≤ 8 Hz; resolver baixa no canvas de análise.
- Pessoa cobre o rosto de propósito → comportamento aceito: preto até o rosto voltar.
- Modelo MediaPipe grande → lazy load; cache HTTP.
- Pronto quando: BDDs verdes no Playwright com fixtures de rosto / sem rosto e RNF-02 / RNF-03 medidos no lab.

## Rollback

- Desligar o gate: `FACE_GATE_ENABLED=false` (flag na web) e voltar a passar o `stream` cru ao peer.
- Remover o plano: apagar este arquivo e a linha no índice.
- Remover o épico do documento: apagar `ep04-visao.html` e a entrada `EP04` em `_build.mjs`.
- Remover o wireframe: apagar `#ep04-deteccao` / `ep04df*` em `docs/wireframes/completo.html` e tirar `wireframe` de `ep04()` no build.
