import { useEffect, type ReactNode } from 'react'
import { useCallBackdrop } from '@/shared/theme/theme'
import { CallMiniBadge } from './CallMiniBadge'
import styles from './CallHost.module.css'
import { useCallMode } from './callMode'
import { RandomCallScreen } from './RandomCallScreen'
import { useRandomCall } from './useRandomCall'

type Props = {
  /** menu do computador, ao lado da chamada */
  menu: ReactNode
  /** a Conta está aberta por cima */
  isCovered: boolean
  /** há par: a chamada precisa continuar montada em outra tela */
  onMatchChange: (hasMatch: boolean) => void
}

/**
 * Dono da chamada (socket, par, câmera e conversa). Fica acima das rotas da Conta:
 * abri-las só cobre a chamada (RN-11). Desmontar encerra tudo.
 */
export function CallHost({ menu, isCovered, onMatchChange }: Props) {
  const call = useRandomCall({ mode: useCallMode(), isAway: isCovered })
  const hasMatch = call.matchId !== null
  useCallBackdrop(!isCovered)

  useEffect(() => {
    onMatchChange(hasMatch)
  }, [hasMatch, onMatchChange])
  useEffect(() => () => onMatchChange(false), [onMatchChange])

  return (
    <>
      {/* RNF-30: menu, palco e conversa ficam no tema Escuro, qualquer que seja o escolhido */}
      <div className={styles.host} data-tema="preto" inert={isCovered}>
        {isCovered ? null : menu}
        <div className={styles.stage} role={isCovered ? undefined : 'main'}>
          <RandomCallScreen call={call} isCovered={isCovered} />
        </div>
      </div>
      {isCovered ? <CallMiniBadge /> : null}
    </>
  )
}
