export const confirmCopy = {
  deactivate: {
    title: 'Desativar conta?',
    body: 'Sua conta fica pausada. Para voltar, entre e reative.',
    confirmLabel: 'desativar',
  },
  remove: {
    title: 'Excluir conta?',
    body: 'Não tem volta. Foto, nome e usuário são apagados.',
    confirmLabel: 'excluir',
  },
  reactivate: {
    title: 'Reativar conta?',
    body: 'Sua conta está desativada. Quer reativar?',
    confirmLabel: 'reativar',
  },
} as const

export const toastMessages = {
  photoSaved: 'Foto atualizada',
  photoRemoved: 'Foto removida',
  nameSaved: 'Nome atualizado',
  themeApplied: 'Tema aplicado',
  cardSaved: 'Cartão salvo nas fotos',
  signedOut: 'Você saiu',
  deactivated: 'Conta desativada',
  deletionRequested: 'Pedido de exclusão enviado',
} as const

const GENERIC = 'Não deu para concluir. Tente de novo.'

export const errorMessages: Record<string, string> = {
  account_deactivated: 'Sua conta está desativada.',
  rate_limited: 'Muitas tentativas. Espere um instante.',
  validation_error: 'Não deu para salvar. Confira os dados.',
  payload_too_large: 'A foto passa de 5 MiB.',
  unsupported_media_type: 'Use JPEG, PNG ou WebP.',
  invalid_badge_code: 'Código inválido. Confira e tente de novo.',
  network_error: 'Sem conexão. Tente de novo.',
  unauthorized: 'Entre de novo.',
}

/** Código desconhecido (inclusive 404 e 500) cai na mensagem genérica. */
export const errorMessage = (code: string) => errorMessages[code] ?? GENERIC
