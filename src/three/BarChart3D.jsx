import { useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { EffectComposer, Bloom } from '@react-three/postprocessing'
import { VITAMIN_C_CHART } from '../data/vitamins'
import { captionTexture } from './textures'
import { uiProgress, damp, clamp } from '../lib/state'

const MAX = 130
const HEIGHT = 3.4
const GAP = 1.5

/** Столбец растёт снизу вверх: масштабируем по Y и на столько же поднимаем. */
function Bar({ item, index, count }) {
  const mesh = useRef()
  const cap = useRef()
  const grown = useRef(0)

  const label = useMemo(
    () => captionTexture(`${item.value}%`, { color: '#fffaf0', size: 72 }),
    [item.value]
  )

  const x = (index - (count - 1) / 2) * GAP
  const full = (item.value / MAX) * HEIGHT

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1)
    // каждый столбец стартует чуть позже предыдущего — получается волна
    const local = clamp((uiProgress.chart - index * 0.07) / 0.55, 0, 1)
    grown.current = damp(grown.current, local, 5, dt)

    const h = Math.max(full * grown.current, 0.001)
    if (mesh.current) {
      mesh.current.scale.y = h
      mesh.current.position.y = h / 2
    }
    if (cap.current) {
      cap.current.position.y = h + 0.42
      cap.current.material.opacity = clamp(grown.current * 1.4 - 0.4, 0, 1)
    }
  })

  return (
    <group position={[x, 0, 0]}>
      <mesh ref={mesh} castShadow>
        <boxGeometry args={[0.78, 1, 0.78]} />
        <meshStandardMaterial
          color={item.color}
          emissive={item.color}
          emissiveIntensity={0.45}
          roughness={0.3}
          metalness={0.1}
        />
      </mesh>

      {/* «сок» на дне — блик под столбцом */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.011, 0]}>
        <circleGeometry args={[0.62, 32]} />
        <meshBasicMaterial color={item.color} transparent opacity={0.35} toneMapped={false} />
      </mesh>

      <mesh ref={cap} scale={[1.05, 0.5, 1]}>
        <planeGeometry args={[1.6, 0.8]} />
        <meshBasicMaterial map={label} transparent opacity={0} toneMapped={false} />
      </mesh>
    </group>
  )
}

function Bars() {
  const group = useRef()
  const { viewport } = useThree()
  const scale = THREE.MathUtils.clamp(viewport.width / 11, 0.5, 1)

  useFrame(({ clock }) => {
    if (group.current) group.current.rotation.y = Math.sin(clock.elapsedTime * 0.2) * 0.08
  })

  return (
    <group ref={group} scale={scale} position={[0, -1.5, 0]}>
      {VITAMIN_C_CHART.map((item, i) => (
        <Bar key={item.label} item={item} index={i} count={VITAMIN_C_CHART.length} />
      ))}

      {/* подиум */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[5.2, 64]} />
        <meshStandardMaterial color="#3a2408" roughness={0.85} metalness={0.1} />
      </mesh>
    </group>
  )
}

export function BarChart3D() {
  return (
    <Canvas
      dpr={[1, 1.6]}
      gl={{ alpha: true, antialias: true }}
      camera={{ position: [0, 1.6, 8.5], fov: 42 }}
      shadows
    >
      <ambientLight intensity={0.5} />
      <directionalLight
        position={[3, 7, 5]}
        intensity={2}
        color="#ffe6bd"
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <pointLight position={[-4, 2, 3]} intensity={16} color="#ff6b35" distance={16} />

      <Bars />

      <EffectComposer disableNormalPass multisampling={0}>
        <Bloom intensity={0.9} luminanceThreshold={0.6} luminanceSmoothing={0.3} mipmapBlur />
      </EffectComposer>
    </Canvas>
  )
}

export default BarChart3D
