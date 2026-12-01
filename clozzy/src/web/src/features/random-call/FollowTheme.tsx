import type { ReactNode } from 'react'
import { useTheme } from '@/shared/theme/theme'
import styles from './FollowTheme.module.css'

/** RNF-30: dentro da chamada preta, a caixa volta ao tema escolhido. */
export function FollowTheme({ children }: { children: ReactNode }) {
  const [theme] = useTheme()
  return (
    <div className={styles.scope} data-tema={theme}>
      {children}
    </div>
  )
}
