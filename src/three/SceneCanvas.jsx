import { Suspense, useCallback, useMemo, useState } from 'react'
import * as THREE from 'three'
import { Canvas } from '@react-three/fiber'
import { AdaptiveDpr, AdaptiveEvents, Preload, PerformanceMonitor } from '@react-three/drei'
import { detectTier, getPreset } from '../lib/quality'
import styles from './SceneCanvas.module.css'

/**
 * Единая обёртка над <Canvas> для всех 3D-сцен сайта.
 *
 * Качество выбирается дважды: сначала по железу (detectTier), затем
 * PerformanceMonitor следит за реальным FPS и понижает пресет, если
 * устройство не тянет. children — функция, получающая активный пресет.
 */
export function SceneCanvas({ children, className = '', interactive = false, ...props }) {
  const [tier, setTier] = useState(detectTier)
  const preset = useMemo(() => getPreset(tier), [tier])

  const decline = useCallback(() => {
    setTier((t) => (t === 'high' ? 'medium' : 'low'))
  }, [])

  const incline = useCallback(() => {
    setTier((t) => (t === 'low' ? 'medium' : t))
  }, [])

  return (
    <div
      className={`${styles.wrap} ${interactive ? styles.interactive : ''} ${className}`}
    >
      <Canvas
        dpr={preset.dpr}
        shadows={preset.shadows}
        gl={{
          antialias: tier !== 'low',
          alpha: false,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
        camera={{ position: [0, 0, 3], fov: 45, near: 0.1, far: 60 }}
        {...props}
      >
        <PerformanceMonitor
          onDecline={decline}
          onIncline={incline}
          flipflops={3}
          factor={1}
        />
        <Suspense fallback={null}>{children(preset)}</Suspense>
        <Preload all />
        <AdaptiveDpr pixelated />
        <AdaptiveEvents />
      </Canvas>
    </div>
  )
}

export default SceneCanvas
