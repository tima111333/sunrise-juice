import { useFrame, useThree } from '@react-three/fiber'
import { pointerState, damp } from '../lib/state'

/**
 * Сглаживает координаты курсора внутри кадра рендера и пересчитывает их
 * в мировые координаты на плоскости z = 0. Всё, что «тянется за мышью»,
 * читает pointerState.sx / sy / wx / wy.
 */
export function PointerRig({ smoothing = 3.2 }) {
  const { camera, viewport } = useThree()

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1)
    pointerState.sx = damp(pointerState.sx, pointerState.x, smoothing, dt)
    pointerState.sy = damp(pointerState.sy, pointerState.y, smoothing, dt)

    const dist = camera.position.z
    const h = 2 * Math.tan((camera.fov * Math.PI) / 360) * dist
    const w = h * (viewport.aspect || 1)
    pointerState.wx = (pointerState.sx * w) / 2
    pointerState.wy = (pointerState.sy * h) / 2
  })

  return null
}

export default PointerRig
