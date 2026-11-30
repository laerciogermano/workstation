import { defaultBrand, useBrand, type BrandImage } from '@/shared/brand/brand'
import styles from './Brand.module.css'

/** As duas versões vão ao DOM; o CSS mostra a do tema (`data-tema`). */
function Themed({ image, alt, className }: { image: BrandImage; alt: string; className: string | undefined }) {
  const dark = image.dark ?? image.light
  const light = image.light ?? image.dark
  return (
    <>
      <img className={`${className} ${styles.onDark}`} src={dark} alt={alt} />
      <img className={`${className} ${styles.onLight}`} src={light} alt={alt} />
    </>
  )
}

function useIdentity() {
  const brand = useBrand()
  return { ...brand, name: brand.name.trim() || defaultBrand.name }
}

/** Símbolo da marca; sem imagem, a inicial do nome. */
export function BrandSymbol() {
  const { name, symbol } = useIdentity()
  if (symbol.dark || symbol.light) return <Themed image={symbol} alt={name} className={styles.symbol} />
  return (
    <span className={`${styles.symbol} ${styles.initial}`} role="img" aria-label={name}>
      {Array.from(name)[0]}
    </span>
  )
}

/** Logo da marca; sem imagem, o nome em texto. */
export function BrandLogo() {
  const { name, logo } = useIdentity()
  if (logo.dark || logo.light) return <Themed image={logo} alt={name} className={styles.logo} />
  return <span className={styles.wordmark}>{name}</span>
}
