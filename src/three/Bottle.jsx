import { useMemo } from 'react'
import * as THREE from 'three'
import { labelTexture } from './textures'

/**
 * Силуэт бутылки задан профилем (радиус, высота) и вращается через LatheGeometry.
 * Так модель весит ~0 КБ и не требует загрузки GLB — идеально для первого экрана.
 */
const OUTER_PROFILE = [
  [0.001, -1.12],
  [0.24, -1.13],
  [0.4, -1.09],
  [0.46, -0.98],
  [0.47, -0.6],
  [0.47, -0.02],
  [0.46, 0.22],
  [0.42, 0.44],
  [0.33, 0.63],
  [0.24, 0.78],
  [0.185, 0.9],
  [0.175, 1.04],
  [0.2, 1.08],
  [0.2, 1.14],
]

const JUICE_PROFILE = [
  [0.001, -1.07],
  [0.23, -1.08],
  [0.38, -1.04],
  [0.43, -0.95],
  [0.435, -0.4],
  [0.43, 0.1],
  [0.4, 0.3],
  [0.34, 0.44],
  [0.001, 0.46],
]

/** Сглаживаем ломаный профиль сплайном — силуэт становится «стеклянным». */
function smoothProfile(profile, samples = 110) {
  const curve = new THREE.SplineCurve(profile.map(([x, y]) => new THREE.Vector2(x, y)))
  return curve.getPoints(samples).map((p) => new THREE.Vector2(Math.max(p.x, 0), p.y))
}

export function Bottle({
  juiceColor = '#ff6b35',
  capColor = '#ff6b35',
  label = { title: 'SUNRISE', subtitle: 'FRESH ORANGE' },
  /** Детализация: 'low' | 'medium' | 'high' — управляет числом сегментов */
  detail = 'medium',
  showLabel = true,
  ...props
}) {
  const seg = detail === 'low' ? 36 : detail === 'high' ? 128 : 72
  const glassPoints = useMemo(
    () => smoothProfile(OUTER_PROFILE, detail === 'low' ? 48 : 110),
    [detail]
  )
  const juicePoints = useMemo(() => smoothProfile(JUICE_PROFILE, 72), [])
  const labelMap = useMemo(
    () => (showLabel ? labelTexture(label) : null),
    [showLabel, label]
  )

  return (
    <group {...props}>
      {/* Стекло: transmission даёт настоящее преломление фона */}
      <mesh castShadow renderOrder={2}>
        <latheGeometry args={[glassPoints, seg]} />
        <meshPhysicalMaterial
          transparent
          transmission={0.9}
          roughness={0.1}
          thickness={0.55}
          ior={1.48}
          reflectivity={0.6}
          clearcoat={1}
          clearcoatRoughness={0.08}
          envMapIntensity={1.4}
          color="#ffffff"
          attenuationColor="#ffd9a0"
          attenuationDistance={2.4}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Сок внутри */}
      <mesh renderOrder={1}>
        <latheGeometry args={[juicePoints, Math.max(24, seg - 16)]} />
        <meshPhysicalMaterial
          color={juiceColor}
          roughness={0.22}
          transmission={0.42}
          thickness={1.1}
          ior={1.34}
          attenuationColor={juiceColor}
          attenuationDistance={0.6}
          emissive={juiceColor}
          emissiveIntensity={0.28}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Крышка */}
      <group position={[0, 1.2, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.215, 0.215, 0.22, 40]} />
          <meshStandardMaterial color={capColor} roughness={0.35} metalness={0.15} />
        </mesh>
        <mesh position={[0, 0.12, 0]}>
          <torusGeometry args={[0.2, 0.022, 12, 40]} />
          <meshStandardMaterial color="#ffd700" roughness={0.25} metalness={0.6} />
        </mesh>
      </group>

      {/* Этикетка */}
      {labelMap && (
        <mesh position={[0, -0.36, 0]} renderOrder={3}>
          <cylinderGeometry args={[0.475, 0.478, 0.66, 64, 1, true]} />
          <meshStandardMaterial
            map={labelMap}
            transparent
            roughness={0.55}
            side={THREE.DoubleSide}
            polygonOffset
            polygonOffsetFactor={-2}
          />
        </mesh>
      )}
    </group>
  )
}

export default Bottle
