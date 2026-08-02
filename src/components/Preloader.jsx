import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useProgress } from '@react-three/drei'
import styles from './Preloader.module.css'

const MIN_DURATION = 900

/**
 * Заставка на время подготовки первой сцены.
 * Ждём и загрузчик three (useProgress), и шрифты, и минимальные 0.9 с —
 * иначе на быстрых машинах экран мигает.
 */
export function Preloader() {
  const { active, progress } = useProgress()
  const [done, setDone] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const started = performance.now()
    const fonts = document.fonts?.ready ?? Promise.resolve()

    Promise.all([fonts]).then(() => {
      const wait = Math.max(0, MIN_DURATION - (performance.now() - started))
      setTimeout(() => setReady(true), wait)
    })
  }, [])

  useEffect(() => {
    if (ready && !active) setDone(true)
  }, [ready, active])

  const shown = Math.round(Math.max(progress, ready ? 100 : progress))

  return (
    <AnimatePresence>
      {!done && (
        <motion.div
          className={styles.root}
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] } }}
        >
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
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default Preloader
