import { Suspense, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, Lightformer, ContactShadows } from '@react-three/drei'
import Bottle from './Bottle'
import { radialGradientTexture } from './textures'
import { damp } from '../lib/state'

/**
 * Одна бутылка в «витрине» карточки товара.
 * При наведении цель поворота увеличивается ровно на 2π — модель делает
 * честный оборот на 360° и останавливается там же, где стояла.
 */
function SpinningBottle({ juice, hovered, detail, spin = 0 }) {
  const group = useRef()
  const target = useRef(0)
  const prevHover = useRef(false)

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1)

    if (hovered && !prevHover.current) target.current += Math.PI * 2
    prevHover.current = hovered
    if (spin) target.current += dt * spin

    const g = group.current
    if (!g) return
    g.rotation.y = damp(g.rotation.y, target.current, 3, dt)
    g.position.y = Math.sin(clock.elapsedTime * 0.9) * 0.05
    g.rotation.z = damp(g.rotation.z, hovered ? 0.06 : 0, 3, dt)
  })

  return (
    <group ref={group}>
      <Bottle
        detail={detail}
        juiceColor={juice.juice}
        capColor={juice.cap}
        label={juice.label}
      />
    </group>
  )
}

/**
 * Канвас карточки. Пока курсора нет, рендерим по требованию (frameloop:
 * demand) — шесть постоянно крутящихся сцен съели бы весь кадровый бюджет.
 */
export function BottleShowcase({
  juice,
  hovered = false,
  active = false,
  detail = 'medium',
  spin = 0,
  scale = 1,
  className,
}) {
  const backdrop = radialGradientTexture(juice.glow, '#fffdf8')

  return (
    <Canvas
      className={className}
      frameloop={active ? 'always' : 'demand'}
      dpr={[1, 1.6]}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      camera={{ position: [0, 0, 4.4], fov: 42 }}
    >
      {/* подложка: стеклу нужно что-то преломлять, иначе оно выглядит пустым */}
      <mesh position={[0, 0, -2.2]} scale={[6, 6, 1]}>
        <planeGeometry />
        <meshBasicMaterial map={backdrop} toneMapped={false} />
      </mesh>

      <ambientLight intensity={0.85} />
      <directionalLight position={[3, 5, 4]} intensity={2.4} color="#fff3d6" />
      <pointLight position={[-3, -1, 2]} intensity={12} color={juice.glow} distance={10} />

      <Suspense fallback={null}>
        <group scale={scale}>
          <SpinningBottle juice={juice} hovered={hovered} detail={detail} spin={spin} />
        </group>

        <ContactShadows
          position={[0, -1.45, 0]}
          opacity={0.35}
          scale={5}
          blur={2.4}
          far={2.5}
          color="#7a3400"
        />

        <Environment resolution={64} frames={1}>
          <color attach="background" args={['#ffd9a0']} />
          <Lightformer intensity={3} position={[0, 4, 3]} scale={[6, 3, 1]} color="#fff6e0" />
          <Lightformer intensity={2} position={[-4, 0, 2]} scale={[3, 5, 1]} color={juice.glow} />
        </Environment>
      </Suspense>
    </Canvas>
  )
}

export default BottleShowcase
