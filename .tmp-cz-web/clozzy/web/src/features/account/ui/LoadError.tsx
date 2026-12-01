import { Notice } from '@/shared/ui/Notice'
import { errorMessages } from '../messages'

type Props = {
  /** `error.code` da API */
  code: string
  onRetry?: () => void
}

/** Erro de tela ou de ação; código desconhecido cai na mensagem genérica. */
export function LoadError({ code, onRetry }: Props) {
  return (
    <Notice tone="error" action={onRetry ? { label: 'tentar de novo', onPress: onRetry } : undefined}>
      {errorMessages[code] ?? errorMessages.network_error}
    </Notice>
  )
}
