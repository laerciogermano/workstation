import { useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { useIsPhone } from '@/features/account/useIsPhone'
import { useScreenTitle } from '@/features/account/useScreenTitle'
import { ConfirmSheet } from '@/shared/ui/ConfirmSheet'
import { showToast } from '@/shared/ui/toastStore'
import { CallClock } from './CallClock'
import { CallControls } from './CallControls'
import { CallHeader } from './CallHeader'
import { captureFrame } from './captureFrame'
import { peerName } from './peerName'
import { PermissionCard } from './PermissionCard'
import styles from './RandomCallScreen.module.css'
import { SelfPip } from './SelfPip'
import { SessionChat } from './SessionChat'
import { useRandomCall, type CallProblem, type CallState, type ReportTarget } from './useRandomCall'
import { VideoStage } from './VideoStage'

const PHOTO_LATER = 'A foto continua no épico de fotos do Direct.'
const PROBLEMS: Record<CallProblem, string> = {
  offline: 'Sem conexão. Tentando de novo…',
  rate_limited: 'Muitas trocas em pouco tempo. Espere um minuto e volte.',
  other_tab: 'O Random Call abriu em outra aba.',
}

function statusOf(state: CallState, problem: CallProblem | null): string | undefined {
  if (problem) return PROBLEMS[problem]
  if (state === 'waiting') return 'Procurando alguém…'
  if (state === 'connecting') return 'Conectando…'
  if (state === 'stopped') return 'Você saiu da fila.'
  return undefined
}

function noteOf(isAsking: boolean, hasMessages: boolean) {
  if (isAsking) return 'as mensagens aparecem aqui depois de liberar'
  return hasMessages ? 'O vídeo da ligação não fica salvo na conversa.' : 'As mensagens ficam só nesta chamada.'
}

/** Entrada do app: compõe a chamada. O estado muda só em `useRandomCall`. */
export function RandomCallScreen() {
  const call = useRandomCall()
  const { state, peer, matchId, messages, media, report, isProbing } = call
  const isPhone = useIsPhone()
  const navigate = useNavigate()
  const remoteVideo = useRef<HTMLVideoElement>(null)
  const [isCardOpen, setCardOpen] = useState(true)
  const [target, setTarget] = useState<ReportTarget | null>(null)
  useScreenTitle('Random Call')

  const isAsking = state === 'permission' || state === 'denied'
  const showsCard = !isProbing && isAsking && isCardOpen
  const hasPeer = state === 'connecting' || state === 'connected'

  function dismissCard() {
    setCardOpen(false)
    showToast('Sem liberar, a chamada não começa')
  }

  function skip() {
    call.skip()
    showToast('Nova pessoa na chamada')
  }

  function stop() {
    call.stop()
    showToast('Chamada desligada')
  }

  function resume() {
    if (isAsking) {
      setCardOpen(true)
      return
    }
    call.resume()
    showToast('Chamada retomada')
  }

  function send(text: string) {
    const isFirst = !messages.some((message) => message.from === 'me')
    const wasSent = call.send(text)
    if (wasSent && isFirst) showToast('A mensagem fica nesta chamada. A ligação continua.')
    return wasSent
  }

  async function switchCamera() {
    if (!(await call.switchCamera())) showToast('Não deu para inverter a câmera')
  }

  /** o quadro é do momento do toque: o par pode sair com a confirmação aberta */
  async function askReport() {
    if (!matchId) return
    const frame = await captureFrame(remoteVideo.current)
    setTarget({ matchId, frame })
  }

  function closeReport() {
    setTarget(null)
    report.reset()
  }

  function confirmReport() {
    if (!target) return
    report.mutate(target, {
      onSuccess: () => {
        closeReport()
        showToast('Denúncia enviada')
      },
    })
  }

  const controls = (
    <CallControls
      variant={isPhone ? 'column' : 'bar'}
      // com a caixa dispensada, o botão verde a traz de volta
      isStopped={state === 'stopped' || (isAsking && !isCardOpen)}
      canSkip={hasPeer}
      canStop={hasPeer || state === 'waiting'}
      canReport={hasPeer}
      hasMedia={Boolean(media.stream)}
      isCameraOff={media.isCameraOff}
      isMuted={media.isMuted}
      onSkip={skip}
      onStop={stop}
      onResume={resume}
      onReport={() => void askReport()}
      onSettings={() => void navigate('/conta')}
      onToggleCamera={media.toggleCamera}
      onToggleMute={media.toggleMute}
      onSwitchCamera={() => void switchCamera()}
    />
  )
  const chat = (
    <SessionChat
      // conversa nova a cada par
      key={matchId ?? 'none'}
      variant={isPhone ? 'overlay' : 'panel'}
      messages={messages}
      peerName={peer ? peerName(peer) : ''}
      canSend={state === 'connected'}
      isLocked={!isPhone && isAsking}
      header={isPhone ? null : <CallHeader variant="card" peer={peer} />}
      note={noteOf(isAsking, messages.length > 0)}
      onSend={send}
      onPhoto={() => showToast(PHOTO_LATER)}
    />
  )
  const clock = <CallClock startedAt={call.connectedAt} endedAt={call.endedAt} />

  return (
    <div className={styles.screen} data-state={state}>
      <section className={styles.stage} aria-label="chamada">
        <h1 className={styles.hidden}>Random Call</h1>
        <VideoStage ref={remoteVideo} stream={call.remoteStream} status={showsCard ? undefined : statusOf(state, call.problem)} />
        {/* no computador, a entrada mostra só a caixa sobre o palco preto */}
        {isPhone || !showsCard ? (
          <SelfPip stream={media.stream} isCameraOff={media.isCameraOff} mirrored={media.facingMode === 'user'} />
        ) : null}
        {isPhone ? (
          <>
            <div className={styles.top} inert={showsCard}>
              <CallHeader variant="tag" peer={peer} />
              {clock}
            </div>
            <div className={styles.sheet} inert={showsCard}>
              {chat}
              {controls}
            </div>
          </>
        ) : showsCard ? null : (
          <>
            {clock}
            {peer ? <span className={styles.name}>{peerName(peer)}</span> : null}
            {controls}
          </>
        )}
        {showsCard ? (
          <PermissionCard
            granted={media.granted}
            problem={media.problem}
            onAllow={(kind) => void call.allow(kind)}
            onDismiss={dismissCard}
            onContinue={() => void call.start()}
          />
        ) : null}
      </section>
      {isPhone ? null : chat}
      <ConfirmSheet
        open={target !== null}
        onOpenChange={closeReport}
        title="Denunciar esta pessoa?"
        body="A chamada acaba agora e vocês não se encontram de novo."
        confirmLabel="denunciar"
        onConfirm={confirmReport}
        busy={report.isPending}
        errorCode={report.isError ? 'Não deu para enviar a denúncia. Tente de novo.' : undefined}
      />
    </div>
  )
}
