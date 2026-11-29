import { Link } from 'react-router'
import { BrandLogo } from './Brand'
import { Icon, type IconName } from './Icon'
import styles from './TabBar.module.css'

export type NavItem = {
  id: string
  label: string
  to?: string
  icon?: IconName
  /** botão de destaque (Criar): só o ícone numa pílula */
  highlight?: boolean
}

type Props = {
  items?: NavItem[]
  activeId: string
  /** mostra em qualquer largura (por padrão: TabBar até 899px, Rail a partir de 900px) */
  always?: boolean
}

const DEFAULT_ITEMS: NavItem[] = [
  { id: 'random-call', label: 'Random Call', icon: 'shuffle' },
  { id: 'shorts', label: 'Shorts', icon: 'shorts' },
  { id: 'lives', label: 'Lives', icon: 'live' },
  { id: 'explorar', label: 'Explorar', icon: 'compass' },
  { id: 'plus', label: '+', icon: 'plus', highlight: true },
  { id: 'direct', label: 'Direct', icon: 'chat' },
  { id: 'conta', label: 'Conta', icon: 'user', to: '/conta' },
]

function NavEntry({ item, active, base }: { item: NavItem; active: boolean; base: string | undefined }) {
  const className = [base, active && styles.on, item.highlight && styles.highlight, !item.to && styles.disabled]
    .filter(Boolean)
    .join(' ')
  const content = (
    <>
      {item.icon ? (
        <span className={styles.icon}>
          <Icon name={item.icon} size={item.highlight ? 22 : 24} />
        </span>
      ) : null}
      <span className={item.highlight && item.icon ? styles.srOnly : styles.label}>{item.label}</span>
    </>
  )
  if (!item.to) {
    return (
      <span className={className} aria-disabled="true">
        {content}
      </span>
    )
  }
  return (
    <Link className={className} to={item.to} aria-current={active ? 'page' : undefined}>
      {content}
    </Link>
  )
}

export function TabBar({ items = DEFAULT_ITEMS, activeId, always }: Props) {
  return (
    <nav className={`${styles.tab} ${always ? styles.always : ''}`} aria-label="principal">
      {items.map((item) => (
        <NavEntry key={item.id} item={item} active={item.id === activeId} base={styles.item} />
      ))}
    </nav>
  )
}

export function Rail({ items = DEFAULT_ITEMS, activeId, always }: Props) {
  return (
    <aside className={`${styles.rail} ${always ? styles.always : ''}`} aria-label="principal">
      <span className={styles.logo}>
        <BrandLogo />
      </span>
      {items.map((item) => (
        <NavEntry key={item.id} item={item} active={item.id === activeId} base={styles.railItem} />
      ))}
    </aside>
  )
}

export const accountNavItems = DEFAULT_ITEMS
