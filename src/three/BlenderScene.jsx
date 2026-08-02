import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer } from '@react-three/drei'
import { EffectComposer, Bloom } from '@react-three/postprocessing'
import { orangeSliceTexture } from './textures'
import { uiProgress, damp, clamp, lerp } from '../lib/state'

const FRUIT_COLORS = ['#ff7a1f', '#d7c23a', '#c0203a', '#ffb300', '#8e1b2e', '#ff5e3a']

/**
 * Фрукты падают в чашу по мере прокрутки: у каждого своя задержка, поэтому
 * они сыплются очередью, а не одним комом. Долетев, переходят в вихрь —
 * радиус спирали сжимается вместе с ростом скорости лезвий.
 */
function Fruits({ count = 9 }) {
  const refs = useRef([])
  const sliceMap = useMemo(() => orangeSliceTexture(), [])

  const items = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        delay: (i / count) * 0.45,
        isSlice: i % 3 === 0,
        color: FRUIT_COLORS[i % FRUIT_COLORS.length],
        size: 0.16 + Math.random() * 0.12,
        angle: (i / count) * Math.PI * 2,
        radius: 0.28 + Math.random() * 0.2,
        spin: 0.6 + Math.random() * 1.4,
        startX: (Math.random() - 0.5) * 0.5,
        startZ: (Math.random() - 0.5) * 0.5,
      })),
    [count]
  )

  const p = useRef(0)

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1)
    p.current = damp(p.current, uiProgress.blender, 4, dt)
    const t = clock.elapsedTime

    items.forEach((item, i) => {
      const mesh = refs.current[i]
      if (!mesh) return

      const fall = clamp((p.current - item.delay) / 0.32, 0, 1)
      const eased = fall * fall * (3 - 2 * fall)

      // высота: старт над чашей -> дно чаши
      const y = lerp(2.9, -0.55, eased)

      // после падения фрукт подхватывает вихрь
      const swirl = clamp((p.current - item.delay - 0.3) / 0.4, 0, 1)
      const a = item.angle + t * (1 + swirl * 6) * item.spin * 0.4
      const r = lerp(0.05, item.radius, 1 - swirl * 0.45)

      mesh.position.set(
        lerp(item.startX, Math.cos(a) * r, eased),
        y + swirl * Math.sin(t * 4 + i) * 0.12,
        lerp(item.startZ, Math.sin(a) * r, eased)
      )
      mesh.rotation.set(t * item.spin, t * item.spin * 1.3, t * 0.6)

      // геометрии единичного радиуса — размер задаём только масштабом
      mesh.scale.setScalar(item.size * (1 - swirl * 0.35))
      mesh.visible = fall > 0
    })
  })

  return (
    <group>
      {items.map((item, i) => (
        <mesh key={i} ref={(el) => (refs.current[i] = el)} scale={0.001} castShadow>
          {item.isSlice ? (
            <cylinderGeometry args={[1, 1, 0.16, 24]} />
          ) : (
            <sphereGeometry args={[1, 20, 20]} />
          )}
          {item.isSlice ? (
            <>
              <meshStandardMaterial attach="material-0" color="#ff8c1a" roughness={0.7} />
              <meshStandardMaterial attach="material-1" map={sliceMap} roughness={0.45} />
              <meshStandardMaterial attach="material-2" map={sliceMap} roughness={0.45} />
            </>
          ) : (
            <meshStandardMaterial
              color={item.color}
              roughness={0.35}
              emissive={item.color}
              emissiveIntensity={0.18}
            />
          )}
        </mesh>
      ))}
    </group>
  )
}

/** Лезвия: скорость вращения растёт вместе с прогрессом прокрутки. */
function Blades() {
  const group = useRef()
  const speed = useRef(0)

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1)
    speed.current = damp(speed.current, uiProgress.blender * 26, 3, dt)
    if (group.current) group.current.rotation.y += speed.current * dt
  })

  return (
    <group ref={group} position={[0, -0.72, 0]}>
      {[0, 1, 2].map((i) => (
        <mesh key={i} rotation={[0, (i / 3) * Math.PI * 2, i % 2 ? 0.26 : -0.26]} castShadow>
          <boxGeometry args={[0.62, 0.022, 0.12]} />
          <meshStandardMaterial color="#d9dde2" metalness={0.95} roughness={0.18} />
        </mesh>
      ))}
      <mesh>
        <cylinderGeometry args={[0.07, 0.07, 0.26, 16]} />
        <meshStandardMaterial color="#9aa2ab" metalness={0.9} roughness={0.25} />
      </mesh>
    </group>
  )
}

/** Уровень сока растёт, а цвет из бледного становится апельсиновым. */
function JuiceLevel() {
  const mesh = useRef()
  const p = useRef(0)
  const colorA = useMemo(() => new THREE.Color('#ffe9c4'), [])
  const colorB = useMemo(() => new THREE.Color('#ff6b35'), [])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1)
    p.current = damp(p.current, uiProgress.blender, 3.4, dt)
    const fill = clamp((p.current - 0.35) / 0.6, 0, 1)
    const h = Math.max(fill * 1.5, 0.001)

    if (mesh.current) {
      mesh.current.scale.y = h
      mesh.current.position.y = -0.85 + h / 2
      mesh.current.material.color.copy(colorA).lerp(colorB, fill)
      mesh.current.material.emissive.copy(colorB)
      mesh.current.material.emissiveIntensity = fill * 0.3
      mesh.current.material.opacity = 0.2 + fill * 0.75
    }
  })

  return (
    <mesh ref={mesh}>
      <cylinderGeometry args={[0.78, 0.7, 1, 40]} />
      <meshPhysicalMaterial
        transparent
        opacity={0.4}
        roughness={0.18}
        transmission={0.5}
        thickness={0.8}
        ior={1.34}
      />
    </mesh>
  )
}

function Blender() {
  const group = useRef()

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1)
    const t = clock.elapsedTime
    if (!group.current) return
    group.current.rotation.y = Math.sin(t * 0.25) * 0.22
    // на высоких оборотах прибор ощутимо дрожит
    const shake = uiProgress.blender * 0.012
    group.current.position.x = Math.sin(t * 40) * shake
    group.current.position.z = Math.cos(t * 37) * shake
    group.current.position.y = damp(group.current.position.y, -0.2, 3, dt)
  })

  return (
    <group ref={group} position={[0, -0.2, 0]}>
      {/* чаша */}
      <mesh>
        <cylinderGeometry args={[0.85, 0.76, 2.3, 48, 1, true]} />
        <meshPhysicalMaterial
          transparent
          transmission={0.92}
          roughness={0.08}
          thickness={0.4}
          ior={1.46}
          clearcoat={1}
          side={THREE.DoubleSide}
          color="#ffffff"
        />
      </mesh>

      {/* носик */}
      <mesh position={[0.82, 1.02, 0]} rotation={[0, 0, -0.5]}>
        <coneGeometry args={[0.16, 0.34, 16, 1, true]} />
        <meshPhysicalMaterial
          transparent
          transmission={0.9}
          roughness={0.1}
          thickness={0.3}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* крышка */}
      <mesh position={[0, 1.22, 0]} castShadow>
        <cylinderGeometry args={[0.88, 0.88, 0.16, 40]} />
        <meshStandardMaterial color="#ff6b35" roughness={0.4} />
      </mesh>
      <mesh position={[0, 1.36, 0]}>
        <torusGeometry args={[0.3, 0.05, 12, 32]} />
        <meshStandardMaterial color="#ffd700" metalness={0.6} roughness={0.25} />
      </mesh>

      <JuiceLevel />
      <Fruits />
      <Blades />

      {/* база и кнопка */}
      <mesh position={[0, -1.55, 0]} castShadow>
        <cylinderGeometry args={[0.95, 1.08, 0.9, 48]} />
        <meshStandardMaterial color="#2d1b00" roughness={0.45} metalness={0.35} />
      </mesh>
      <mesh position={[0, -1.12, 0]}>
        <torusGeometry args={[0.96, 0.045, 12, 48]} />
        <meshStandardMaterial color="#ffd700" metalness={0.8} roughness={0.2} />
      </mesh>
      <mesh position={[0.72, -1.5, 0.62]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.17, 0.17, 0.1, 24]} />
        <meshStandardMaterial
          color="#ff6b35"
          emissive="#ff6b35"
          emissiveIntensity={1.4}
          toneMapped={false}
        />
      </mesh>
    </group>
  )
}

export function BlenderScene() {
  return (
    <Canvas
      dpr={[1, 1.7]}
      shadows
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      camera={{ position: [0, 0.4, 6.2], fov: 42 }}
    >
      <ambientLight intensity={0.7} />
      <directionalLight
        position={[3, 6, 4]}
        intensity={2.4}
        color="#fff3d6"
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <pointLight position={[-3, 1, 3]} intensity={14} color="#ff8c42" distance={12} />

      <Blender />

      <ContactShadows
        position={[0, -2.22, 0]}
        opacity={0.4}
        scale={8}
        blur={2.8}
        far={4}
        color="#5c2600"
      />

      <Environment resolution={128} frames={1}>
        <color attach="background" args={['#ffd9a0']} />
        <Lightformer intensity={3} position={[0, 5, 3]} scale={[8, 4, 1]} color="#fff6e0" />
        <Lightformer intensity={2} position={[-5, 0, 2]} scale={[4, 6, 1]} color="#ff8c42" />
      </Environment>

      <EffectComposer disableNormalPass multisampling={0}>
        <Bloom intensity={0.7} luminanceThreshold={0.85} luminanceSmoothing={0.25} mipmapBlur />
      </EffectComposer>
    </Canvas>
  )
}

export default BlenderScene
