import type { ReactNode } from 'react'
import { Icon, type IconName } from '@/shared/ui/Icon'
import styles from './CallControls.module.css'

type Props = {
  /** `column` no celular · `bar` no computador */
  variant: 'column' | 'bar'
  isStopped: boolean
  canSkip: boolean
  canStop: boolean
  canReport: boolean
  /** há câmera e microfone abertos */
  hasMedia: boolean
  isCameraOff: boolean
  isMuted: boolean
  onSkip: () => void
  onStop: () => void
  onResume: () => void
  onReport: () => void
  onSettings: () => void
  onToggleCamera: () => void
  onToggleMute: () => void
  onSwitchCamera: () => void
  /** o botão Curtir, quando há par e a API aceita */
  like?: ReactNode
}

type ControlProps = {
  icon: IconName
  label: string
  tone?: 'end' | 'resume' | 'report'
  isPressed?: boolean
  disabled?: boolean
  onPress: () => void
}

/**
 * Controles da chamada. No celular, só ícones, em coluna; no computador, uma barra.
 * Nos dois, Denunciar fica longe e Pular fica à mão (RN-14).
 */
export function CallControls({ variant, isStopped, onResume, onStop, ...props }: Props) {
  const isBar = variant === 'bar'

  function control({ icon, label, tone, isPressed, disabled, onPress }: ControlProps) {
    return (
      <button
        type="button"
        className={`${styles.control} ${tone ? styles[tone] : ''}`}
        aria-label={isBar ? undefined : label}
        aria-pressed={isPressed}
        disabled={disabled}
        onClick={onPress}
      >
        <Icon name={icon} size={isBar ? 18 : 22} />
        {isBar ? label : null}
      </button>
    )
  }

  const skip = control({ icon: 'skip', label: isBar ? 'Pular' : 'pular', disabled: !props.canSkip, onPress: props.onSkip })
  const power = isStopped
    ? control({ icon: 'phone', label: isBar ? 'Voltar' : 'voltar', tone: 'resume', onPress: onResume })
    : control({
        icon: 'phone',
        label: isBar ? 'Stop' : 'desligar',
        tone: 'end',
        disabled: !props.canStop,
        onPress: onStop,
      })
  const report = control({
    icon: 'flag',
    label: isBar ? 'Denunciar' : 'denunciar',
    tone: 'report',
    disabled: !props.canReport,
    onPress: props.onReport,
  })

  return (
    <div
      className={`${styles.controls} ${styles[variant]}`}
      data-like={props.like ? true : undefined}
      role="group"
      aria-label="controles da chamada"
    >
      {isBar ? (
        <>
          {report}
          {power}
          {props.like}
          {skip}
        </>
      ) : (
        <>
          {report}
          {control({ icon: 'user', label: 'configurações', onPress: props.onSettings })}
          {control({
            icon: 'shuffle',
            label: 'inverter',
            disabled: !props.hasMedia,
            onPress: props.onSwitchCamera,
          })}
          {control({
            icon: props.isCameraOff ? 'videooff' : 'video',
            label: 'câmera',
            isPressed: props.isCameraOff,
            disabled: !props.hasMedia,
            onPress: props.onToggleCamera,
          })}
          {control({
            icon: props.isMuted ? 'micoff' : 'mic',
            label: 'mudo',
            isPressed: props.isMuted,
            disabled: !props.hasMedia,
            onPress: props.onToggleMute,
          })}
          {props.like}
          {power}
          {skip}
        </>
      )}
    </div>
  )
}
