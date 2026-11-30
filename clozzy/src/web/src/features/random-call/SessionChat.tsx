import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Icon } from '@/shared/ui/Icon'
import { CHAT_MAX_LENGTH } from './contract'
import { PlusMenu } from './PlusMenu'
import styles from './SessionChat.module.css'
import type { ChatMessage } from './useRandomCall'

type Props = {
  /** `overlay` sobre o vídeo (celular) · `panel` na coluna da direita (computador) */
  variant: 'overlay' | 'panel'
  messages: ChatMessage[]
  peerName: string
  /** há par conectado para receber */
  canSend: boolean
  /** painel apagado e sem toque até liberar câmera e microfone */
  isLocked?: boolean
  /** em cima da conversa, no painel */
  header?: ReactNode
  note?: string
  /** `false` = não foi enviada */
  onSend: (text: string) => boolean
  onPhoto: () => void
}

/** Mensagens da chamada: texto puro, só enquanto o par existir. */
export function SessionChat({ variant, messages, peerName, canSend, isLocked, header, note, onSend, onPhoto }: Props) {
  const [draft, setDraft] = useState('')
  const [isMenuOpen, setMenuOpen] = useState(false)
  const log = useRef<HTMLDivElement>(null)
  const isPanel = variant === 'panel'
  /** esperando a sua resposta (F04) */
  const isReplying = isPanel && messages.at(-1)?.from === 'peer'

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight
  }, [messages.length])

  function submit(event: FormEvent) {
    event.preventDefault()
    if (onSend(draft)) setDraft('')
  }

  return (
    <section
      className={`${styles[variant]} ${isLocked ? styles.locked : ''}`}
      aria-label="conversa da chamada"
      inert={isLocked}
    >
      {header}
      <div
        ref={log}
        className={`${styles.log} ${isMenuOpen ? styles.covered : ''}`}
        role="log"
        aria-label="mensagens"
        // alcançável pelo teclado quando há o que rolar
        tabIndex={messages.length > 0 ? 0 : undefined}
      >
        {messages.map((message) => (
          <p key={message.id} className={`${styles.message} ${styles[message.from]}`}>
            {message.from === 'peer' && !isPanel ? (
              <>
                <b className={styles.author}>{peerName}</b>{' '}
              </>
            ) : null}
            {message.text}
          </p>
        ))}
      </div>
      {note && isPanel ? <p className={styles.note}>{note}</p> : null}
      <form className={styles.composer} onSubmit={submit}>
        {!isPanel ? <PlusMenu isOpen={isMenuOpen} onOpenChange={setMenuOpen} onPhoto={onPhoto} /> : null}
        {isPanel && !isReplying ? (
          <button type="button" className={styles.icon} aria-label="Anexar" onClick={onPhoto}>
            <Icon name="plus" />
          </button>
        ) : null}
        <input
          className={styles.input}
          aria-label="Mensagem"
          placeholder={isReplying ? 'escrever…' : isPanel ? 'mensagem…' : 'mensagem'}
          maxLength={CHAT_MAX_LENGTH}
          autoComplete="off"
          enterKeyHint="send"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <button
          type="submit"
          className={isReplying ? styles.reply : `${styles.icon} ${styles.send}`}
          aria-label="Enviar"
          disabled={!canSend || draft.trim() === ''}
        >
          {isReplying ? 'Enviar' : <Icon name="send" />}
        </button>
      </form>
    </section>
  )
}
