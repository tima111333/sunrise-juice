import { useMemo, useState } from 'react'
import { play } from '../lib/sound'
import styles from './JuiceButton.module.css'

/**
 * Кнопка «В корзину»: при наведении из-под неё вылетают капли сока.
 * Частицы — обычные span'ы с CSS-анимацией: для десятка капель это дешевле
 * и надёжнее, чем поднимать ради них ещё один WebGL-контекст.
 */
export function JuiceButton({ children, count = 12, onClick, ...props }) {
  const [hovered, setHovered] = useState(false)

  const drops = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: (Math.random() - 0.5) * 160,
        delay: (i / count) * 0.45,
        duration: 0.75 + Math.random() * 0.6,
        size: 5 + Math.random() * 7,
        rise: 60 + Math.random() * 70,
      })),
    [count]
  )

  return (
    <button
      className={styles.btn}
      onPointerEnter={() => {
        setHovered(true)
        play('bubble', { pitch: 1.4, length: 0.12 })
      }}
      onPointerLeave={() => setHovered(false)}
      onClick={(e) => {
        // капли летят — и одновременно слышно, как наливают
        play('pour', { length: 0.8 })
        onClick?.(e)
      }}
      {...props}
    >
      <span className={styles.label}>{children}</span>
      <span className={styles.shine} aria-hidden="true" />

      <span className={styles.drops} aria-hidden="true">
        {hovered &&
          drops.map((d, i) => (
            <span
              key={i}
              className={styles.drop}
              style={{
                '--x': `${d.x}px`,
                '--rise': `${d.rise}px`,
                '--size': `${d.size}px`,
                animationDelay: `${d.delay}s`,
                animationDuration: `${d.duration}s`,
              }}
            />
          ))}
      </span>
    </button>
  )
}

export default JuiceButton
