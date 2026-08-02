import { Suspense, lazy, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer } from '@react-three/drei'
import { EffectComposer, Bloom, DepthOfField, Vignette } from '@react-three/postprocessing'

import Backdrop from './Backdrop'
import Bottle from './Bottle'
import JuiceParticles from './JuiceParticles'
import PointerRig from './PointerRig'
import CausticFloor from './CausticFloor'
import { scrollState, pointerState, damp, smoothstep } from '../lib/state'

/** Дольки апельсина подгружаются отдельным чанком уже после первого кадра. */
const OrangeSlices = lazy(() => import('./OrangeSlices'))

/**
 * Камера: от z = 3 (нос к носу с бутылкой) до z = 8 при скролле.
 * Двигаем не через GSAP-твин объекта камеры, а через damp по прогрессу:
 * ScrollTrigger даёт цель, useFrame доводит — никаких рывков при резком скролле.
 */
function CameraRig() {
  const progress = useRef(0)

  useFrame(({ camera }, delta) => {
    const dt = Math.min(delta, 0.1)
    progress.current = damp(progress.current, scrollState.hero, 4, dt)
    const p = smoothstep(progress.current)

    camera.position.z = 3 + p * 5 // 3 → 8
    camera.position.y = p * 0.55
    camera.position.x = -p * 0.9 + pointerState.sx * 0.18 * (1 - p * 0.6)

    camera.lookAt(0.6 * p, 0.1 - p * 0.1, 0)
  })

  return null
}

/**
 * Бутылка: при скролле уезжает вправо, слегка вглубь и уменьшается,
 * освобождая центр под контент.
 */
function BottleRig({ detail, showSlices, sliceCount }) {
  const group = useRef()
  const inner = useRef()
  const progress = useRef(0)
  const { viewport, camera } = useThree()

  /* Насколько далеко вправо можно увести бутылку, чтобы она не улетела
     за край кадра на узких экранах. На широких получается ~5, как в ТЗ. */
  const targetX = useMemo(() => {
    const halfH = Math.tan((camera.fov * Math.PI) / 360) * 8
    const halfW = halfH * (viewport.aspect || 1.6)
    return THREE.MathUtils.clamp(halfW * 0.58, 1.4, 5)
  }, [camera.fov, viewport.aspect])

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1)
    const t = clock.elapsedTime
    progress.current = damp(progress.current, scrollState.hero, 4, dt)
    const p = smoothstep(progress.current)

    const g = group.current
    if (g) {
      g.position.x = p * targetX
      g.position.z = -p * 1.6
      g.position.y = -0.05 + Math.sin(t * 0.7) * 0.06 // покачивание на «волне»
      const s = 1 - p * 0.35
      g.scale.setScalar(s)
    }

    const i = inner.current
    if (i) {
      // медленное вращение + лёгкий доворот к курсору
      i.rotation.y = t * 0.18 + pointerState.sx * 0.35
      i.rotation.z = damp(i.rotation.z, pointerState.sy * -0.09, 2, dt)
      i.rotation.x = Math.sin(t * 0.5) * 0.03
    }
  })

  return (
    <group ref={group}>
      <group ref={inner}>
        <Bottle detail={detail} />
        {showSlices && (
          <Suspense fallback={null}>
            <OrangeSlices count={sliceCount} radius={1.45} />
          </Suspense>
        )}
      </group>
    </group>
  )
}

/** Плавно ведём фокус DOF за бутылкой, пока та уезжает. */
function DofTracker({ dofRef }) {
  const target = useMemo(() => new THREE.Vector3(), [])
  const progress = useRef(0)

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1)
    progress.current = damp(progress.current, scrollState.hero, 4, dt)
    const p = smoothstep(progress.current)
    target.set(p * 2.4, 0, -p * 1.6)
    if (dofRef.current) dofRef.current.target = target
  })

  return null
}

export function HeroScene({ preset }) {
  const dofRef = useRef()

  return (
    <>
      <PointerRig />
      <CameraRig />

      <Backdrop />

      {/* Свет «утреннего солнца» */}
      <ambientLight intensity={0.75} />
      <directionalLight
        position={[4, 6, 5]}
        intensity={2.6}
        color="#fff3d6"
        castShadow={preset.shadows}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-far={20}
      />
      <pointLight position={[-3, -1, 2]} intensity={18} color="#ff6b35" distance={12} />
      <pointLight position={[3, 2, -2]} intensity={14} color="#ffd700" distance={14} />

      {/* Окружение собирается прямо в памяти — без внешних HDR-файлов */}
      <Environment resolution={192} frames={1}>
        <color attach="background" args={['#ffb066']} />
        <Lightformer intensity={3} position={[0, 4, 3]} scale={[8, 4, 1]} color="#fff6e0" />
        <Lightformer
          intensity={2.2}
          position={[-4, 1, 2]}
          scale={[4, 6, 1]}
          color="#ff8c42"
        />
        <Lightformer intensity={1.6} position={[4, -1, 1]} scale={[4, 4, 1]} color="#ffd700" />
      </Environment>

      <BottleRig
        detail={preset.particles > 1500 ? 'high' : preset.particles > 600 ? 'medium' : 'low'}
        showSlices={preset.slices > 0}
        sliceCount={preset.slices}
      />

      {preset.caustics && <CausticFloor y={-1.5} size={5.5} intensity={0.85} />}

      {preset.shadows && (
        <ContactShadows
          position={[0, -1.52, 0]}
          opacity={0.45}
          scale={7}
          blur={2.6}
          far={3}
          color="#8a3b00"
        />
      )}

      <JuiceParticles count={preset.particles} />

      <EffectComposer disableNormalPass multisampling={0}>
        {preset.bloom && (
          /* Порог высокий: фон и так яркий, при низком пороге
             блум «замыливает» весь кадр вместо бликов на стекле. */
          <Bloom
            intensity={0.6}
            luminanceThreshold={0.92}
            luminanceSmoothing={0.2}
            mipmapBlur
          />
        )}
        {preset.dof && (
          <DepthOfField
            ref={dofRef}
            focusDistance={0.012}
            focalLength={0.035}
            bokehScale={3.2}
          />
        )}
        <Vignette eskil={false} offset={0.25} darkness={0.55} />
      </EffectComposer>

      {preset.dof && <DofTracker dofRef={dofRef} />}
    </>
  )
}

export default HeroScene
