import { Link } from 'react-router'
import styles from './TabBar.module.css'

export type NavItem = {
  id: string
  label: string
  to?: string
}

type Props = {
  items: NavItem[]
  activeId: string
}

const DEFAULT_ITEMS: NavItem[] = [
  { id: 'random-call', label: 'Random Call' },
  { id: 'shorts', label: 'Shorts' },
  { id: 'lives', label: 'Lives' },
  { id: 'explorar', label: 'Explorar' },
  { id: 'plus', label: '+' },
  { id: 'direct', label: 'Direct' },
  { id: 'conta', label: 'Conta', to: '/conta' },
]

export function TabBar({ items = DEFAULT_ITEMS, activeId }: Props) {
  return (
    <nav className={styles.tab} aria-label="principal">
      {items.map((item) => {
        const active = item.id === activeId
        const className = `${styles.item} ${active ? styles.on : ''}`
        if (!item.to) {
          return (
            <span key={item.id} className={`${className} ${styles.disabled}`} aria-disabled="true">
              {item.label}
            </span>
          )
        }
        return (
          <Link key={item.id} className={className} to={item.to} aria-current={active ? 'page' : undefined}>
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}

export function Rail({ items = DEFAULT_ITEMS, activeId }: Props) {
  return (
    <aside className={styles.rail} aria-label="principal">
      {items.map((item) => {
        const active = item.id === activeId
        const className = `${styles.railItem} ${active ? styles.on : ''}`
        if (!item.to) {
          return (
            <span key={item.id} className={`${className} ${styles.disabled}`} aria-disabled="true">
              {item.label}
            </span>
          )
        }
        return (
          <Link key={item.id} className={className} to={item.to} aria-current={active ? 'page' : undefined}>
            {item.label}
          </Link>
        )
      })}
    </aside>
  )
}

export const accountNavItems = DEFAULT_ITEMS
