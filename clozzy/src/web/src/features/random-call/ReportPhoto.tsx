import { useCallback } from 'react'
import styles from './ReportPhoto.module.css'

/** A foto que vai com a denúncia. `undefined` = não havia imagem na hora do toque. */
export function ReportPhoto({ frame }: { frame?: Blob }) {
  /** o endereço da foto vive o tempo da imagem na tela */
  const show = useCallback(
    (image: HTMLImageElement | null) => {
      if (!image || !frame) return
      const url = URL.createObjectURL(frame)
      image.src = url
      return () => URL.revokeObjectURL(url)
    },
    [frame],
  )

  if (!frame) return <p className={styles.empty}>Sem imagem da pessoa nesta hora.</p>
  return <img ref={show} className={styles.photo} alt="foto da pessoa que você vai denunciar" />
}
