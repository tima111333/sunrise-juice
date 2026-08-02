import { Suspense, useRef } from 'react'
import { Link } from 'react-router-dom'
import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import Bottle from '../three/Bottle'
import styles from './NotFound.module.css'

/** Бутылка кувыркается и улетает от зрителя — и возвращается по кругу. */
function FlyingBottle() {
  const group = useRef()

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const loop = (t * 0.25) % 1 // 0 → 1 и снова

    group.current.position.set(
      -2.4 + loop * 5,
      Math.sin(loop * Math.PI) * 1.2 - 0.3,
      -loop * 4
    )
    group.current.rotation.set(t * 0.9, t * 1.4, Math.sin(t) * 0.6)
    group.current.scale.setScalar(1 - loop * 0.35)
  })

  return (
    <group ref={group}>
      <Bottle detail="low" showLabel={false} />
    </group>
  )
}

export default function NotFound() {
  return (
    <div className={styles.page}>
      <div className={styles.canvas}>
        <Canvas
          dpr={[1, 1.5]}
          camera={{ position: [0, 0, 5], fov: 45 }}
          gl={{ alpha: true, antialias: true }}
        >
          <ambientLight intensity={0.9} />
          <directionalLight position={[4, 5, 4]} intensity={2.4} color="#fff3d6" />
          <Suspense fallback={null}>
            <FlyingBottle />
            <Environment resolution={128} frames={1}>
              <color attach="background" args={['#ffb066']} />
              <Lightformer intensity={3} position={[0, 4, 3]} scale={[8, 4, 1]} />
            </Environment>
          </Suspense>
        </Canvas>
      </div>

      <div className={`container ${styles.inner}`}>
        <p className={styles.code}>404</p>
        <h1 className={styles.title}>Этот сок уже разобрали</h1>
        <p className={styles.lead}>
          Страницы по такому адресу нет — возможно, она уехала с утренней доставкой.
        </p>
        <Link to="/" className={styles.btn}>
          Вернуться на главную
        </Link>
      </div>
    </div>
  )
}
