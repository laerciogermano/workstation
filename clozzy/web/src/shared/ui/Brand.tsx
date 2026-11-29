import logoDark from './assets/logo-estrela-preto-transparente.svg'
import logoLight from './assets/logo-estrela-branco-transparente.svg'
import symbolLight from './assets/simbolo-branco-arco-preto.svg'
import symbolDark from './assets/simbolo-preto-transparente.svg'
import styles from './Brand.module.css'

/** As duas versões vão ao DOM; o CSS mostra a do tema (`data-tema`). */
function Themed({ dark, light, className }: { dark: string; light: string; className: string | undefined }) {
  return (
    <>
      <img className={`${className} ${styles.onDark}`} src={dark} alt="Clozzy" />
      <img className={`${className} ${styles.onLight}`} src={light} alt="Clozzy" />
    </>
  )
}

export function BrandSymbol() {
  return <Themed dark={symbolDark} light={symbolLight} className={styles.symbol} />
}

export function BrandLogo() {
  return <Themed dark={logoDark} light={logoLight} className={styles.logo} />
}
