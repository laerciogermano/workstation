export const confirmCopy = {
  signOut: {
    title: 'Sair deste aparelho?',
    body: 'Ao tocar em entrar, você volta para esta mesma conta.',
    confirmLabel: 'sair',
  },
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

export const errorMessages: Record<string, string> = {
  account_deactivated: 'Sua conta está desativada.',
  rate_limited: 'Muitas tentativas. Espere um instante.',
  validation_error: 'Não deu para salvar. Confira os dados.',
  payload_too_large: 'A foto passa de 5 MiB.',
  unsupported_media_type: 'Use JPEG, PNG ou WebP.',
  invalid_badge_code: 'Código inválido. Confira e tente de novo.',
  network_error: 'Não deu para entrar.',
  unknown: 'Não deu para concluir. Tente de novo.',
  not_found: 'Não deu para concluir. Tente de novo.',
  internal_error: 'Não deu para concluir. Tente de novo.',
  unauthorized: 'Entre de novo.',
  csrf_rejected: 'Não deu para concluir. Tente de novo.',
}
