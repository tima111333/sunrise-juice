import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { digitTexture } from './textures'
import { damp } from '../lib/state'

/** Ближайшая доставка — каждый день в 08:00. */
function nextDelivery(now = new Date()) {
  const target = new Date(now)
  target.setHours(8, 0, 0, 0)
  if (target <= now) target.setDate(target.getDate() + 1)
  return target
}

function useCountdown() {
  const [left, setLeft] = useState(() => nextDelivery() - new Date())

  useEffect(() => {
    const id = setInterval(() => setLeft(nextDelivery() - new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  const total = Math.max(0, Math.floor(left / 1000))
  const h = String(Math.floor(total / 3600)).padStart(2, '0')
  const m = String(Math.floor((total % 3600) / 60)).padStart(2, '0')
  const s = String(total % 60).padStart(2, '0')
  return [h, m, s]
}

/**
 * Одна цифра табло. При смене значения карточка переворачивается по X,
 * а текстура подменяется ровно в середине оборота — как на вокзальном табло.
 */
function Digit({ char, x }) {
  const mesh = useRef()
  const flip = useRef(0)
  const shown = useRef(char)
  const [, force] = useState(0)

  useEffect(() => {
    if (char !== shown.current) flip.current = 1
  }, [char])

  const texture = useMemo(() => digitTexture(shown.current), [shown.current])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1)
    if (flip.current > 0) {
      flip.current = Math.max(0, flip.current - dt * 3.2)
      // на середине переворота показываем уже новое значение
      if (flip.current < 0.5 && shown.current !== char) {
        shown.current = char
        force((v) => v + 1)
      }
    }
    if (mesh.current) {
      mesh.current.rotation.x = flip.current * Math.PI
      mesh.current.position.y = damp(mesh.current.position.y, 0, 4, dt)
    }
  })

  return (
    <group position={[x, 0, 0]}>
      <mesh ref={mesh}>
        <planeGeometry args={[0.86, 1.1]} />
        <meshBasicMaterial map={texture} toneMapped={false} side={2} />
      </mesh>
    </group>
  )
}

function Colon({ x }) {
  const group = useRef()
  useFrame(({ clock }) => {
    if (group.current) {
      const on = Math.sin(clock.elapsedTime * 3.2) > 0
      group.current.children.forEach((c) => (c.material.opacity = on ? 1 : 0.25))
    }
  })

  return (
    <group ref={group} position={[x, 0, 0]}>
      {[0.22, -0.22].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <circleGeometry args={[0.07, 20]} />
          <meshBasicMaterial color="#ff6b35" transparent toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}

function Board() {
  const [h, m, s] = useCountdown()
  const chars = [h[0], h[1], null, m[0], m[1], null, s[0], s[1]]

  const group = useRef()
  const { viewport } = useThree()

  useFrame(({ clock }) => {
    if (group.current) {
      group.current.rotation.y = Math.sin(clock.elapsedTime * 0.5) * 0.08
      group.current.rotation.x = Math.sin(clock.elapsedTime * 0.35) * 0.04
    }
  })

  let cursor = 0
  const items = chars.map((c, i) => {
    const width = c === null ? 0.42 : 0.94
    const x = cursor + width / 2
    cursor += width
    return { c, x, key: i }
  })
  const offset = cursor / 2

  /**
   * Табло вписывается в канвас само. Колонка с таймером узкая и высокая,
   * поэтому решает ширина: без этой подгонки крайние цифры уезжали за кадр.
   * Запас 0.9 по ширине — на покачивание доски, оно добавляет перспективы.
   */
  const BOARD_HEIGHT = 1.2
  const fit = Math.min(
    (viewport.width * 0.9) / cursor,
    (viewport.height * 0.8) / BOARD_HEIGHT,
    1.4
  )

  return (
    <group ref={group} scale={fit}>
      {items.map(({ c, x, key }) =>
        c === null ? (
          <Colon key={key} x={x - offset} />
        ) : (
          <Digit key={key} char={c} x={x - offset} />
        )
      )}
    </group>
  )
}

export function Countdown3D() {
  return (
    <Canvas
      dpr={[1, 1.6]}
      gl={{ alpha: true, antialias: true }}
      camera={{ position: [0, 0, 4.4], fov: 42 }}
    >
      <ambientLight intensity={1} />
      <Board />
    </Canvas>
  )
}

export default Countdown3D
