import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer } from '@react-three/drei'
import { EffectComposer, Bloom } from '@react-three/postprocessing'
import { cityMapTexture, dashTexture } from './textures'
import { uiProgress, pointerState, damp, clamp } from '../lib/state'

/** Опорные точки маршрута — от цеха до последнего адреса. */
const ROUTE_POINTS = [
  [-4.3, 0, 2.5],
  [-2.4, 0, -0.7],
  [-0.1, 0, 1.3],
  [2.2, 0, -1.5],
  [4.4, 0, 0.9],
]

function useRoute() {
  return useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(
      ROUTE_POINTS.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
      false,
      'catmullrom',
      0.4
    )
    return curve
  }, [])
}

/** Труба-маршрут с бегущим пунктиром. */
function Route({ curve }) {
  const mat = useRef()
  const dash = useMemo(() => dashTexture(), [])
  const geometry = useMemo(() => new THREE.TubeGeometry(curve, 160, 0.075, 12, false), [curve])

  useFrame((_, delta) => {
    dash.offset.x -= delta * 0.55
  })

  return (
    <mesh geometry={geometry} position={[0, 0.08, 0]}>
      <meshStandardMaterial
        ref={mat}
        map={dash}
        emissiveMap={dash}
        emissive="#ff6b35"
        emissiveIntensity={1.1}
        roughness={0.4}
        toneMapped={false}
      />
    </mesh>
  )
}

/** Точки-остановки: загораются по мере прокрутки. */
function Stops({ curve, count = 5 }) {
  const refs = useRef([])
  const positions = useMemo(
    () => Array.from({ length: count }, (_, i) => curve.getPointAt(i / (count - 1))),
    [curve, count]
  )

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1)
    const t = clock.elapsedTime
    positions.forEach((_, i) => {
      const m = refs.current[i]
      if (!m) return
      const reached = uiProgress.route >= i / count
      const target = reached ? 1 : 0.35
      m.scale.setScalar(damp(m.scale.x, target * (1 + Math.sin(t * 3 + i) * 0.08), 4, dt))
      m.material.emissiveIntensity = damp(
        m.material.emissiveIntensity,
        reached ? 2.4 : 0.3,
        4,
        dt
      )
    })
  })

  return (
    <group>
      {positions.map((p, i) => (
        <group key={i} position={[p.x, 0.1, p.z]}>
          <mesh ref={(el) => (refs.current[i] = el)}>
            <sphereGeometry args={[0.16, 20, 20]} />
            <meshStandardMaterial
              color="#ffd700"
              emissive="#ffd700"
              emissiveIntensity={0.3}
              toneMapped={false}
            />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.09, 0]}>
            <ringGeometry args={[0.24, 0.3, 32]} />
            <meshBasicMaterial color="#ff6b35" transparent opacity={0.55} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** Грузовичок: едет по кривой, кузов кренится на поворотах. */
function Truck({ curve }) {
  const group = useRef()
  const wheels = useRef([])
  const up = useMemo(() => new THREE.Vector3(0, 1, 0), [])
  const look = useMemo(() => new THREE.Vector3(), [])

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1)
    const g = group.current
    if (!g) return

    // едет по кругу сам по себе, прокрутка лишь подталкивает вперёд
    const t = (clock.elapsedTime * 0.055 + uiProgress.route * 0.5) % 1
    const p = curve.getPointAt(t)
    const tangent = curve.getTangentAt(t)

    g.position.set(p.x, 0.2, p.z)
    look.copy(p).add(tangent)
    g.lookAt(look.x, 0.2, look.z)

    // крен на повороте
    const turn = tangent.clone().cross(up).y
    g.rotation.z = damp(g.rotation.z, turn * 0.12, 3, dt)

    wheels.current.forEach((w) => w && (w.rotation.x += dt * 9))
  })

  return (
    <group ref={group}>
      {/* кузов */}
      <mesh position={[0, 0.26, -0.1]} castShadow>
        <boxGeometry args={[0.42, 0.36, 0.62]} />
        <meshStandardMaterial color="#fffaf0" roughness={0.45} />
      </mesh>
      {/* оранжевая полоса-бренд */}
      <mesh position={[0, 0.16, -0.1]}>
        <boxGeometry args={[0.44, 0.1, 0.64]} />
        <meshStandardMaterial
          color="#ff6b35"
          emissive="#ff6b35"
          emissiveIntensity={0.35}
          roughness={0.4}
        />
      </mesh>
      {/* кабина */}
      <mesh position={[0, 0.2, 0.34]} castShadow>
        <boxGeometry args={[0.38, 0.28, 0.3]} />
        <meshStandardMaterial color="#ff8c42" roughness={0.4} />
      </mesh>
      {/* стекло */}
      <mesh position={[0, 0.24, 0.5]}>
        <boxGeometry args={[0.3, 0.16, 0.02]} />
        <meshStandardMaterial color="#bfe6f5" metalness={0.4} roughness={0.15} />
      </mesh>
      {/* фары */}
      <mesh position={[0, 0.13, 0.5]}>
        <boxGeometry args={[0.26, 0.05, 0.02]} />
        <meshStandardMaterial
          color="#fff3c4"
          emissive="#fff3c4"
          emissiveIntensity={2.2}
          toneMapped={false}
        />
      </mesh>

      {[
        [-0.22, 0.07, 0.3],
        [0.22, 0.07, 0.3],
        [-0.22, 0.07, -0.28],
        [0.22, 0.07, -0.28],
      ].map((pos, i) => (
        <mesh
          key={i}
          ref={(el) => (wheels.current[i] = el)}
          position={pos}
          rotation={[0, 0, Math.PI / 2]}
        >
          <cylinderGeometry args={[0.09, 0.09, 0.05, 16]} />
          <meshStandardMaterial color="#2d1b00" roughness={0.8} />
        </mesh>
      ))}
    </group>
  )
}

/** Несколько условных зданий, чтобы карта не выглядела плоской. */
function City() {
  const blocks = useMemo(() => {
    const rand = (() => {
      let s = 21
      return () => ((s = (s * 16807) % 2147483647) / 2147483647)
    })()
    return Array.from({ length: 22 }, () => ({
      x: (rand() - 0.5) * 11,
      z: (rand() - 0.5) * 6.4,
      w: 0.35 + rand() * 0.5,
      d: 0.35 + rand() * 0.5,
      h: 0.2 + rand() * 0.9,
      warm: rand() > 0.6,
    })).filter((b) => Math.abs(b.z) > 0.5 || Math.abs(b.x) > 4.8)
  }, [])

  return (
    <group>
      {blocks.map((b, i) => (
        <mesh key={i} position={[b.x, b.h / 2, b.z]} castShadow receiveShadow>
          <boxGeometry args={[b.w, b.h, b.d]} />
          <meshStandardMaterial
            color={b.warm ? '#ffd9a0' : '#fff6e6'}
            roughness={0.75}
          />
        </mesh>
      ))}
    </group>
  )
}

function Scene() {
  const curve = useRoute()
  const group = useRef()
  const map = useMemo(() => cityMapTexture(), [])
  const { viewport } = useThree()
  const scale = THREE.MathUtils.clamp(viewport.width / 12, 0.55, 1)

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1)
    if (!group.current) return
    group.current.rotation.y = damp(group.current.rotation.y, pointerState.sx * 0.22, 2, dt)
    group.current.rotation.x = damp(
      group.current.rotation.x,
      clamp(-pointerState.sy * 0.08, -0.12, 0.12),
      2,
      dt
    )
  })

  return (
    <group ref={group} scale={scale}>
      {/* подложка-карта */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[12.4, 7.8]} />
        <meshStandardMaterial map={map} roughness={0.9} />
      </mesh>
      {/* борт «стола» — в тон тёмной подложке карты */}
      <mesh position={[0, -0.16, 0]}>
        <boxGeometry args={[12.4, 0.3, 7.8]} />
        <meshStandardMaterial color="#1c1409" roughness={0.85} />
      </mesh>

      <City />
      <Route curve={curve} />
      <Stops curve={curve} />
      <Truck curve={curve} />
    </group>
  )
}

export function DeliveryMap() {
  return (
    <Canvas
      dpr={[1, 1.7]}
      shadows
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      camera={{ position: [0, 5.4, 6.6], fov: 40 }}
    >
      {/* Света меньше, чем в остальных сценах: карта должна остаться тёмной,
          иначе светящийся маршрут снова растворится в подложке. */}
      <ambientLight intensity={0.45} />
      <directionalLight
        position={[4, 8, 5]}
        intensity={1.8}
        color="#fff3d6"
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <pointLight position={[-4, 3, -2]} intensity={18} color="#ff8c42" distance={16} />

      <Scene />

      <ContactShadows position={[0, -0.02, 0]} opacity={0.25} scale={14} blur={2.6} far={4} />

      <Environment resolution={96} frames={1}>
        <color attach="background" args={['#4a3520']} />
        <Lightformer intensity={2.2} position={[0, 6, 3]} scale={[10, 4, 1]} color="#ffe6bd" />
      </Environment>

      <EffectComposer disableNormalPass multisampling={0}>
        <Bloom intensity={0.8} luminanceThreshold={0.8} luminanceSmoothing={0.25} mipmapBlur />
      </EffectComposer>
    </Canvas>
  )
}

export default DeliveryMap
