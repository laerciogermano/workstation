import type { Account } from '@/shared/api/types'

const ID_TAIL = 8

/** Textos do cartão, iguais na tela e no PNG (D22). */
export const cardText = ({ id, handle }: Pick<Account, 'id' | 'handle'>) => ({
  title: handle ? `@${handle}` : '@voce',
  subtitle: `conta ativa · ${id.slice(-ID_TAIL)}`,
  footnote: 'mostre para entrar com sua conta',
})
