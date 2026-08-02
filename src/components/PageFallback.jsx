import styles from './PageFallback.module.css'

/** Заглушка на время загрузки чанка страницы. */
export function PageFallback() {
  return (
    <div className={styles.root}>
      <span className={styles.spinner} aria-hidden="true" />
      <p>Наливаем…</p>
    </div>
  )
}

export default PageFallback
