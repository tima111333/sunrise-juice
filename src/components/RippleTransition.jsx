import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import * as THREE from 'three'
import { Canvas, useFrame } from '@react-three/fiber'
import styles from './RippleTransition.module.css'

/**
 * Переход между страницами: по экрану расходится волна, как по поверхности сока.
 * Канвас монтируется только на время перехода (~1.1 с) и не мешает основной сцене.
 */
const VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

const FRAG = /* glsl */ `
  uniform float uProgress;   // 0 -> 1 за один переход
  uniform float uTime;
  uniform vec2  uAspect;
  uniform vec3  uColorA;
  uniform vec3  uColorB;

  varying vec2 vUv;

  void main() {
    vec2 uv = (vUv - 0.5) * uAspect;
    float d = length(uv);

    // фронт волны уходит от центра к краям и обратно
    float front = uProgress * 1.6;
    float ring = smoothstep(front, front - 0.28, d);

    // рябь позади фронта
    float ripple = sin((d * 26.0 - uProgress * 22.0)) * 0.5 + 0.5;
    ripple *= smoothstep(front, front - 0.6, d) * (1.0 - uProgress);

    // «шторка» закрывается в первой половине и открывается во второй
    float veil = 1.0 - abs(uProgress * 2.0 - 1.0);
    float alpha = clamp(ring * veil * 1.15 + ripple * 0.28 * veil, 0.0, 1.0);

    vec3 color = mix(uColorA, uColorB, ripple * 0.6 + d * 0.35);
    color += ripple * 0.25;

    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }
`

function RipplePlane({ onDone }) {
  const start = useRef(performance.now())
  const DURATION = 1100

  const uniforms = useMemo(
    () => ({
      uProgress: { value: 0 },
      uTime: { value: 0 },
      uAspect: { value: new THREE.Vector2(1, 1) },
      uColorA: { value: new THREE.Color('#ff6b35') },
      uColorB: { value: new THREE.Color('#ffd700') },
    }),
    []
  )

  useFrame(({ size, clock }) => {
    const t = (performance.now() - start.current) / DURATION
    uniforms.uProgress.value = Math.min(t, 1)
    uniforms.uTime.value = clock.elapsedTime
    uniforms.uAspect.value.set(Math.max(1, size.width / size.height), 1)
    if (t >= 1) onDone()
  })

  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        vertexShader={VERT}
        fragmentShader={FRAG}
        uniforms={uniforms}
        transparent
        depthTest={false}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  )
}

export function RippleTransition() {
  const { pathname } = useLocation()
  const [active, setActive] = useState(false)
  /* Сравниваем сам путь, а не «первый ли это запуск»: в dev-режиме
     StrictMode прогоняет эффект дважды, и флаг дал бы волну на старте. */
  const prevPath = useRef(pathname)

  useEffect(() => {
    if (prevPath.current === pathname) return
    prevPath.current = pathname
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    setActive(true)
  }, [pathname])

  /* Страховка: если вкладка неактивна, rAF не идёт и overlay не снялся бы сам. */
  useEffect(() => {
    if (!active) return
    const id = setTimeout(() => setActive(false), 1600)
    return () => clearTimeout(id)
  }, [active])

  if (!active) return null

  return (
    <div className={styles.overlay} aria-hidden="true">
      <Canvas
        dpr={[1, 1.5]}
        gl={{ alpha: true, antialias: false, powerPreference: 'low-power' }}
        camera={{ position: [0, 0, 1] }}
      >
        <RipplePlane onDone={() => setActive(false)} />
      </Canvas>
    </div>
  )
}

export default RippleTransition
