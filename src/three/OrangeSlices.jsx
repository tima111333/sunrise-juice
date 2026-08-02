import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { orangeSliceTexture } from './textures'

/**
 * Дольки апельсина, летающие по спирали вокруг бутылки.
 * Спираль = равномерное вращение по углу + синусоидальное смещение по Y,
 * фаза у каждой дольки своя, поэтому строй не выглядит «каруселью».
 */
export function OrangeSlices({
  count = 8,
  radius = 1.35,
  height = 2.1,
  speed = 0.22,
  scaleFactor = 1,
}) {
  const group = useRef()
  const map = useMemo(() => orangeSliceTexture(), [])

  const slices = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        phase: (i / count) * Math.PI * 2,
        radius: radius * (0.78 + Math.random() * 0.45),
        speed: speed * (0.7 + Math.random() * 0.7) * (i % 2 ? 1 : -1),
        yAmp: 0.25 + Math.random() * 0.4,
        ySpeed: 0.35 + Math.random() * 0.5,
        scale: (0.55 + Math.random() * 0.6) * scaleFactor,
        tilt: (Math.random() - 0.5) * 1.4,
        spin: (Math.random() - 0.5) * 1.2,
      })),
    [count, radius, speed, scaleFactor]
  )

  const refs = useRef([])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    refs.current.forEach((mesh, i) => {
      if (!mesh) return
      const s = slices[i]
      const a = s.phase + t * s.speed
      // спираль: высота привязана и к углу, и к собственному синусу
      const y =
        Math.sin(a * 1.5) * s.yAmp + Math.sin(t * s.ySpeed + s.phase) * 0.28
      mesh.position.set(
        Math.cos(a) * s.radius,
        y * (height / 2.1),
        Math.sin(a) * s.radius
      )
      mesh.rotation.x = s.tilt + Math.sin(t * 0.4 + s.phase) * 0.25
      mesh.rotation.y = t * s.spin + s.phase
      mesh.rotation.z = Math.cos(t * 0.3 + s.phase) * 0.3
    })
  })

  return (
    <group ref={group}>
      {slices.map((s, i) => (
        <mesh
          key={i}
          ref={(el) => (refs.current[i] = el)}
          scale={s.scale}
          castShadow
        >
          <cylinderGeometry args={[0.42, 0.42, 0.055, 40]} />
          {/* 0 — бок (кожура), 1 — верх, 2 — низ */}
          <meshStandardMaterial attach="material-0" color="#ff8c1a" roughness={0.75} />
          <meshStandardMaterial
            attach="material-1"
            map={map}
            roughness={0.4}
            emissive="#ff7a1f"
            emissiveIntensity={0.18}
          />
          <meshStandardMaterial
            attach="material-2"
            map={map}
            roughness={0.4}
            emissive="#ff7a1f"
            emissiveIntensity={0.18}
          />
        </mesh>
      ))}
    </group>
  )
}

export default OrangeSlices
