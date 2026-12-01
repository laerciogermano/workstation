import { useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { useIsPhone } from '@/features/account/useIsPhone'
import { useScreenTitle } from '@/features/account/useScreenTitle'
import { ConfirmSheet } from '@/shared/ui/ConfirmSheet'
import { Icon } from '@/shared/ui/Icon'
import { showToast } from '@/shared/ui/toastStore'
import { CallClock } from './CallClock'
import { CallControls } from './CallControls'
import { CallHeader } from './CallHeader'
import { CallMenu } from './CallMenu'
import { setCallMode, useIsNearbyDisabled, type CallMode } from './callMode'
import { captureFrame } from './captureFrame'
import { FollowTheme } from './FollowTheme'
import { LikeButton } from './LikeButton'
import { LikeFeedback } from './LikeFeedback'
import { LocationCard } from './LocationCard'
import { ModeSwitch } from './ModeSwitch'
import { peerName } from './peerName'
import { PermissionCard } from './PermissionCard'
import styles from './RandomCallScreen.module.css'
import { ReportPhoto } from './ReportPhoto'
import { SelfPip } from './SelfPip'
import { SessionChat } from './SessionChat'
import { playShutter } from './shutterSound'
import { useCallLike } from './useCallLike'
import type { CallProblem, CallState, ReportTarget, useRandomCall } from './useRandomCall'
import { VideoStage } from './VideoStage'

const PHOTO_LATER = 'A foto continua no épico de fotos do Direct.'
const NO_FACE = 'Coloque o rosto na câmera. Sem rosto, seu vídeo fica preto.'
const PROBLEMS: Record<CallProblem, string> = {
  offline: 'Sem conexão. Tentando de novo…',
  rate_limited: 'Muitas trocas em pouco tempo. Espere um minuto e volte.',
  other_tab: 'O Random Call abriu em outra aba.',
}

type StatusInput = { state: CallState; problem: CallProblem | null; mode: CallMode; isLocating: boolean }

function statusOf({ state, problem, mode, isLocating }: StatusInput): string | undefined {
  if (problem) return PROBLEMS[problem]
  if (state === 'waiting' && mode === 'nearby') {
    return isLocating ? 'Pedindo a localização…' : 'Procurando alguém por perto…'
  }
  if (state === 'waiting') return 'Procurando alguém…'
  if (state === 'connecting') return 'Conectando…'
  if (state === 'stopped') return 'Você saiu da fila.'
  return undefined
}

function noteOf(isAsking: boolean, hasMessages: boolean) {
  if (isAsking) return 'as mensagens aparecem aqui depois de liberar'
  return hasMessages ? 'O vídeo da ligação não fica salvo na conversa.' : 'As mensagens ficam só nesta chamada.'
}

type Props = {
  call: ReturnType<typeof useRandomCall>
  /** menu do computador */
  menu?: ReactNode
  /** outra tela está por cima */
  isCovered?: boolean
}

/** Entrada do app: compõe a chamada. O estado muda só em `useRandomCall`. */
export function RandomCallScreen({ call, menu, isCovered }: Props) {
  const { state, peer, matchId, messages, media, report, isProbing, mode, location, distanceM } = call
  const likes = useCallLike(call.likes, matchId)
  const isNearbyDisabled = useIsNearbyDisabled()
  const isPhone = useIsPhone()
  const navigate = useNavigate()
  const remoteVideo = useRef<HTMLVideoElement>(null)
  const [isCardOpen, setCardOpen] = useState(true)
  const [target, setTarget] = useState<ReportTarget | null>(null)
  useScreenTitle(isCovered ? null : 'Random Call')

  const isAsking = state === 'permission' || state === 'denied'
  const showsCard = !isProbing && isAsking && isCardOpen
  const hasPeer = state === 'connecting' || state === 'connected'
  const locationProblem = mode === 'nearby' && !showsCard ? location.problem : null
  const showsLike = hasPeer && call.canLike && !likes.isDisabled
  /** com uma caixa aberta, o resto do palco não recebe toque nem foco */
  const isBlocked = showsCard || locationProblem !== null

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

  async function like() {
    const refusal = await likes.like()
    if (refusal === 'rate_limited') showToast('Muitos toques. Espere um instante.')
    if (refusal === 'timeout') showToast('Não deu para curtir. Tente de novo.')
  }

  /** o quadro é do momento do toque: o par pode sair com a confirmação aberta */
  async function askReport() {
    if (!matchId) return
    // antes de qualquer espera: o iOS só toca o som dentro do toque
    playShutter()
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
      onToggleCamera={media.toggleCamera}
      onToggleMute={media.toggleMute}
      onSwitchCamera={() => void switchCamera()}
      like={
        showsLike ? (
          <LikeButton variant={isPhone ? 'column' : 'bar'} isLiked={likes.iLiked} onLike={() => void like()} />
        ) : undefined
      }
    />
  )
  const clock = <CallClock startedAt={call.connectedAt} endedAt={call.endedAt} />
  /** no computador, quem está na chamada e o tempo embaixo ficam em cima da conversa */
  const person = (
    <div className={styles.person}>
      <CallHeader variant="card" peer={peer} distanceM={distanceM} />
      {showsCard ? null : clock}
    </div>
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
      header={isPhone ? null : person}
      note={noteOf(isAsking, messages.length > 0)}
      onSend={send}
      onPhoto={() => showToast(PHOTO_LATER)}
    />
  )

  return (
    <div className={styles.screen} data-state={state}>
      <section className={styles.stage} aria-label="chamada">
        <h1 className={styles.hidden}>Random Call</h1>
        {/* coberta pela Conta, a gaveta sai: aberta, ficaria por cima dela */}
        {isPhone || isCovered ? null : <CallMenu>{menu}</CallMenu>}
        {/* RN-16: a conta fica no canto de cima, acima do seu quadro, mesmo com uma caixa aberta */}
        <button type="button" className={styles.account} aria-label="configurações" onClick={() => void navigate('/conta')}>
          <Icon name="user" size={20} />
        </button>
        <VideoStage
          ref={remoteVideo}
          stream={call.remoteStream}
          status={
            showsCard || locationProblem
              ? undefined
              : statusOf({ state, problem: call.problem, mode, isLocating: !location.position })
          }
          // com uma caixa aberta, o aviso espera
          warning={call.isFaceHidden && !isBlocked ? NO_FACE : undefined}
        />
        {showsCard || isNearbyDisabled ? null : <ModeSwitch mode={mode} onChange={setCallMode} />}
        {matchId ? (
          <LikeFeedback
            // animação nova a cada par
            key={matchId}
            peerName={peer ? peerName(peer) : ''}
            peerLiked={likes.peerLiked}
            isMutual={likes.mutual}
          />
        ) : null}
        {/* no computador, a entrada mostra só a caixa sobre o palco preto */}
        {isPhone || !showsCard ? (
          <SelfPip
            stream={call.outgoingStream}
            isCameraOff={media.isCameraOff}
            mirrored={media.facingMode === 'user'}
          />
        ) : null}
        {isPhone ? (
          <>
            <div className={styles.top} inert={isBlocked}>
              <CallHeader variant="tag" peer={peer} distanceM={distanceM} />
              {clock}
            </div>
            <div className={styles.sheet} inert={isBlocked}>
              {chat}
              {controls}
            </div>
          </>
        ) : showsCard ? null : (
          <>
            {peer ? <span className={styles.name}>{peerName(peer)}</span> : null}
            {controls}
          </>
        )}
        <FollowTheme>
          {locationProblem ? (
            <LocationCard
              problem={locationProblem}
              onRetry={location.retry}
              onLeave={() => setCallMode('random')}
            />
          ) : null}
          {showsCard ? (
            <PermissionCard
              granted={media.granted}
              problem={media.problem}
              onAllow={(kind) => void call.allow(kind)}
              onDismiss={dismissCard}
              onContinue={() => void call.start()}
            />
          ) : null}
        </FollowTheme>
      </section>
      {isPhone ? null : chat}
      <FollowTheme>
        <ConfirmSheet
          open={target !== null && !isCovered}
          onOpenChange={closeReport}
          title="Denunciar esta pessoa?"
          body="A chamada acaba agora e vocês não se encontram de novo."
          media={target ? <ReportPhoto frame={target.frame} /> : null}
          confirmLabel="denunciar"
          onConfirm={confirmReport}
          busy={report.isPending}
          errorCode={report.isError ? 'Não deu para enviar a denúncia. Tente de novo.' : undefined}
        />
      </FollowTheme>
    </div>
  )
}
