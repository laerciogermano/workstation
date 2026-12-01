import { Icon } from '@/shared/ui/Icon'
import controls from './CallControls.module.css'
import styles from './LikeButton.module.css'

type Props = {
  /** `column` no celular (só o ícone) · `bar` no computador */
  variant: 'column' | 'bar'
  isLiked: boolean
  onLike: () => void
}

/** Curtir o par. Um toque por chamada. */
export function LikeButton({ variant, isLiked, onLike }: Props) {
  const isBar = variant === 'bar'
  return (
    <button
      type="button"
      className={`${controls.control} ${styles.like}`}
      aria-label={isBar ? undefined : 'curtir'}
      aria-pressed={isLiked}
      onClick={onLike}
    >
      <Icon name="heart" size={isBar ? 18 : 22} />
      {isBar ? 'Curtir' : null}
    </button>
  )
}
