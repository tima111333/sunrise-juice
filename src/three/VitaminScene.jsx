import { useRef } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import { VITAMINS } from '../data/vitamins'
import { pointerState, damp } from '../lib/state'
import { play } from '../lib/sound'

/**
 * Одна витаминная сфера: стеклянная оболочка, светящееся ядро и кольцо-орбита.
 * Активная сфера вырастает и разгорается, остальные приглушаются —
 * так взгляд не спорит между четырьмя источниками света.
 */
function VitaminOrb({ vitamin, index, active, dimmed, onHover }) {
  const group = useRef()
  const core = useRef()
  const ring = useRef()
  const shell = useRef()

  const base = new THREE.Vector3((index - 1.5) * 2.35, index % 2 ? 0.35 : -0.35, 0)

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1)
    const t = clock.elapsedTime
    const g = group.current
    if (!g) return

    // свободное парение + лёгкий отклик на курсор
    g.position.x = base.x + pointerState.sx * 0.25
    g.position.y = base.y + Math.sin(t * 0.8 + index) * 0.22 + pointerState.sy * 0.18
    g.position.z = Math.sin(t * 0.5 + index * 2) * 0.35

    const targetScale = active ? 1.32 : dimmed ? 0.82 : 1
    const s = damp(g.scale.x, targetScale, 4, dt)
    g.scale.setScalar(s)

    g.rotation.y = t * 0.25 + index

    if (core.current) {
      const target = active ? 2.6 : dimmed ? 0.55 : 1.25
      core.current.material.emissiveIntensity = damp(
        core.current.material.emissiveIntensity,
        target,
        4,
        dt
      )
    }

    if (shell.current) {
      shell.current.material.opacity = damp(
        shell.current.material.opacity,
        dimmed ? 0.5 : 1,
        4,
        dt
      )
    }

    if (ring.current) {
      ring.current.rotation.x = t * 0.6 + index
      ring.current.rotation.y = t * 0.4
    }
  })

  return (
    <group
      ref={group}
      onPointerOver={(e) => {
        e.stopPropagation()
        // тон падает слева направо: четыре сферы звучат как один аккорд
        play('ding', { pitch: 1.25 - index * 0.15 })
        onHover(vitamin.id)
      }}
      onPointerOut={() => onHover(null)}
    >
      {/* стеклянная оболочка */}
      <mesh ref={shell}>
        <sphereGeometry args={[1, 48, 48]} />
        <meshPhysicalMaterial
          transparent
          opacity={1}
          transmission={0.72}
          roughness={0.06}
          thickness={1.4}
          ior={1.42}
          clearcoat={1}
          iridescence={0.5}
          iridescenceIOR={1.6}
          color={vitamin.color}
          attenuationColor={vitamin.color}
          attenuationDistance={1.6}
        />
      </mesh>

      {/* светящееся ядро — его подхватывает bloom */}
      <mesh ref={core} scale={0.46}>
        <sphereGeometry args={[1, 32, 32]} />
        <meshStandardMaterial
          color={vitamin.color}
          emissive={vitamin.color}
          emissiveIntensity={1.25}
          toneMapped={false}
        />
      </mesh>

      {/* орбита */}
      <mesh ref={ring} rotation={[Math.PI / 2.4, 0, 0]}>
        <torusGeometry args={[1.45, 0.012, 8, 96]} />
        <meshStandardMaterial
          color={vitamin.color}
          emissive={vitamin.color}
          emissiveIntensity={1.6}
          toneMapped={false}
        />
      </mesh>
    </group>
  )
}

function Orbs({ activeId, onHover }) {
  const group = useRef()
  const { viewport } = useThree()

  // на узких экранах сжимаем весь ряд, чтобы крайние сферы не уезжали за кадр
  const scale = THREE.MathUtils.clamp(viewport.width / 13, 0.46, 1)

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1)
    if (group.current) {
      group.current.rotation.y = damp(group.current.rotation.y, pointerState.sx * 0.12, 2, dt)
    }
  })

  return (
    <group ref={group} scale={scale}>
      {VITAMINS.map((v, i) => (
        <VitaminOrb
          key={v.id}
          vitamin={v}
          index={i}
          active={activeId === v.id}
          dimmed={Boolean(activeId) && activeId !== v.id}
          onHover={onHover}
        />
      ))}
    </group>
  )
}

export function VitaminScene({ activeId, onHover }) {
  return (
    <Canvas
      dpr={[1, 1.8]}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      camera={{ position: [0, 0, 8], fov: 45 }}
    >
      <ambientLight intensity={0.35} />
      <directionalLight position={[3, 5, 6]} intensity={1.4} color="#fff0d0" />
      <pointLight position={[0, 0, 4]} intensity={22} color="#ffb066" distance={16} />

      <Orbs activeId={activeId} onHover={onHover} />

      <Environment resolution={96} frames={1}>
        <color attach="background" args={['#3a2200']} />
        <Lightformer intensity={2.4} position={[0, 4, 3]} scale={[8, 3, 1]} color="#ffd9a0" />
        <Lightformer intensity={1.6} position={[-5, -2, 2]} scale={[4, 4, 1]} color="#ff6b35" />
      </Environment>

      <EffectComposer disableNormalPass multisampling={0}>
        <Bloom intensity={1.5} luminanceThreshold={0.55} luminanceSmoothing={0.3} mipmapBlur />
        <Vignette offset={0.3} darkness={0.7} />
      </EffectComposer>
    </Canvas>
  )
}

export default VitaminScene
