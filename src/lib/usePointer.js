import { useEffect } from 'react'
import { pointerState } from './state'

/**
 * Глобальный трекинг курсора/пальца. Пишем в модульный объект, а не в стейт:
 * значения читает useFrame, ре-рендеры React тут не нужны.
 */
export function usePointerTracking() {
  useEffect(() => {
    const setFrom = (clientX, clientY) => {
      pointerState.x = (clientX / window.innerWidth) * 2 - 1
      pointerState.y = -((clientY / window.innerHeight) * 2 - 1)
      pointerState.active = true
    }

    const onMove = (e) => setFrom(e.clientX, e.clientY)
    const onTouch = (e) => {
      const t = e.touches[0]
      if (t) setFrom(t.clientX, t.clientY)
    }
    const onLeave = () => {
      pointerState.active = false
      pointerState.x = 0
      pointerState.y = 0
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('touchmove', onTouch, { passive: true })
    window.addEventListener('pointerleave', onLeave)
    document.addEventListener('mouseleave', onLeave)

    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('touchmove', onTouch)
      window.removeEventListener('pointerleave', onLeave)
      document.removeEventListener('mouseleave', onLeave)
    }
  }, [])
}
