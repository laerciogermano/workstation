# Opção de inverter câmera — Random Call

## Objetivo

- Permitir troca da câmera local entre frente e traseira durante a chamada.
- Manter o mesmo `MediaStream` e o par WebRTC sem nova oferta SDP.

## Comportamento

- O botão `inverter` aparece na coluna de controles do celular.
- O toque pede a face oposta com `facingMode: { ideal }`.
- A trilha de vídeo antiga para e sai do `MediaStream`.
- A trilha nova entra no mesmo `MediaStream`.
- O estado ligado/desligado da câmera permanece.
- Se existir par, `RTCRtpSender.replaceTrack` envia a trilha nova.
- Se a face oposta falhar, a trilha atual permanece e a UI mostra toast.
- A prévia local usa espelho só com `facingMode: user`.
- A prévia local não usa espelho com `facingMode: environment`.

## Integração

- `useLocalMedia.switchCamera` troca a face e devolve a trilha nova.
- `useRandomCall.switchCamera` chama a mídia e `replaceVideo` no par.
- `peer.replaceVideoTrack` aplica `replaceTrack` no sender de vídeo.
- `CallControls` dispara `onSwitchCamera`.
- `SelfPip` recebe `mirrored` conforme a face ativa.

## Testes

- Unitário: troca `user` → `environment` → `user` e chama `replaceVideoTrack`.
- Unitário: falha de `getUserMedia` mostra toast e não para a trilha atual.
- E2E: o controle `inverter` entra na lista de botões do celular.

## Arquivos

- `clozzy/src/web/src/features/random-call/useLocalMedia.ts`
- `clozzy/src/web/src/features/random-call/peer.ts`
- `clozzy/src/web/src/features/random-call/useRandomCall.ts`
- `clozzy/src/web/src/features/random-call/CallControls.tsx`
- `clozzy/src/web/src/features/random-call/SelfPip.tsx`
- `clozzy/src/web/src/features/random-call/SelfPip.module.css`
- `clozzy/src/web/src/features/random-call/RandomCallScreen.tsx`
- `clozzy/docs/ep02/conteudo.html`
- `clozzy/implementation-plan/EP-02-random-call.md`
- `clozzy/docs/prototipo-hifi/js/screens-a.js`

## Antes → depois

- Antes: `facingMode` fixo em `user`; sem controle de inversão.
- Depois: troca frente ↔ traseira na chamada; espelho só na frente.

## Rollback

- Reverter os arquivos listados acima para o commit anterior a esta entrega.
