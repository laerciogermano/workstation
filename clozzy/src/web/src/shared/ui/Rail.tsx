import { Link } from 'react-router'
import { BrandLogo } from './Brand'
import { Icon, type IconName } from './Icon'
import styles from './Rail.module.css'

export type RailItem = {
  id: string
  label: string
  icon: IconName
  /** sem rota, a linha é um botão (`onPress`) */
  to?: string
  onPress?: () => void
  /** botão cheio, só com o ícone (criar) */
  isAction?: boolean
}

type Props = {
  items: RailItem[]
  activeId: string
  /** mostra em qualquer largura (por padrão, só a partir de 768px) */
  always?: boolean
}

/** Menu lateral do desktop. No celular não há menu. */
export function Rail({ items, activeId, always }: Props) {
  return (
    <nav className={`${styles.rail} ${always ? styles.always : ''}`} aria-label="principal">
      <span className={styles.logo}>
        <BrandLogo />
      </span>
      {items.map((item) => {
        const active = item.id === activeId
        const className = `${styles.item} ${active ? styles.on : ''} ${item.isAction ? styles.action : ''}`
        const content = (
          <>
            <Icon name={item.icon} />
            {item.isAction ? null : item.label}
          </>
        )
        if (!item.to) {
          return (
            <button
              key={item.id}
              type="button"
              className={className}
              aria-label={item.isAction ? item.label : undefined}
              onClick={item.onPress}
            >
              {content}
            </button>
          )
        }
        return (
          <Link key={item.id} className={className} to={item.to} aria-current={active ? 'page' : undefined}>
            {content}
          </Link>
        )
      })}
    </nav>
  )
}
