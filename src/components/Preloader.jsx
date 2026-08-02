import { useEffect, useState } from 'react'
import styles from './Preloader.module.css'

/* Ровно столько, чтобы заставка не мигала на быстрых машинах.
   Раньше было 900 мс — полсекунды пустого ожидания на ровном месте. */
const MIN_DURATION = 450

/**
 * Заставка на время подготовки первого экрана: ждём шрифты и минимальные
 * пол-секунды, иначе на быстрых машинах она просто мигает.
 *
 * Раньше прогресс брался из useProgress() drei — но ассетов, которые он
 * считает, в проекте нет (всё процедурное), зато этот импорт затаскивал
 * весь three.js в стартовый чанк. Теперь полоса идёт по времени.
 *
 * Исчезновение — на CSS-переходе, а не на framer-motion: заставка рисуется
 * первой, и тащить ради одного фейда 88 КБ библиотеки на критический путь
 * было бы расточительно.
 */
const FADE_MS = 700

export function Preloader() {
  const [done, setDone] = useState(false)
  const [ready, setReady] = useState(false)
  const [progress, setProgress] = useState(8)

  useEffect(() => {
    const started = performance.now()
    const fonts = document.fonts?.ready ?? Promise.resolve()

    const tick = setInterval(() => {
      const elapsed = performance.now() - started
      setProgress(Math.min(96, 8 + (elapsed / MIN_DURATION) * 88))
    }, 60)

    fonts.then(() => {
      const wait = Math.max(0, MIN_DURATION - (performance.now() - started))
      setTimeout(() => setReady(true), wait)
    })

    return () => clearInterval(tick)
  }, [])

  /* Сначала запускаем фейд классом, и только после него снимаем узел. */
  useEffect(() => {
    if (!ready) return
    const id = setTimeout(() => setDone(true), FADE_MS)
    return () => clearTimeout(id)
  }, [ready])

  if (done) return null

  const shown = Math.round(ready ? 100 : progress)

  return (
    <div className={`${styles.root} ${ready ? styles.hiding : ''}`}>
      <div className={styles.inner}>
        <div className={styles.glass}>
          <span className={styles.drop} aria-hidden="true" />
        </div>
        <p className={styles.brand}>SUNRISE JUICE</p>
        <div className={styles.bar}>
          <span style={{ transform: `scaleX(${shown / 100})` }} />
        </div>
        <p className={styles.pct}>{shown}%</p>
      </div>
    </div>
  )
}

export default Preloader
