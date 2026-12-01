import { Link } from 'react-router'
import { BrandLogo } from './Brand'
import { Icon, type IconName } from './Icon'
import styles from './Rail.module.css'

export type RailItem = {
  id: string
  label: string
  icon: IconName
  to: string
}

type Props = {
  items: RailItem[]
  activeId: string
  /** mostra em qualquer largura (por padrão, só a partir de 768px) */
  always?: boolean
}

/** Menu lateral do desktop. No celular o EP01 não tem menu. */
export function Rail({ items, activeId, always }: Props) {
  return (
    <nav className={`${styles.rail} ${always ? styles.always : ''}`} aria-label="principal">
      <span className={styles.logo}>
        <BrandLogo />
      </span>
      {items.map((item) => {
        const active = item.id === activeId
        return (
          <Link
            key={item.id}
            className={`${styles.item} ${active ? styles.on : ''}`}
            to={item.to}
            aria-current={active ? 'page' : undefined}
          >
            <Icon name={item.icon} />
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}
