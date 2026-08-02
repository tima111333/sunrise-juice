import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { pointerState, scrollState, damp } from '../lib/state'

/**
 * Градиентный фон #FF6B35 → #FFD700 живёт в 3D-сцене, а не в CSS:
 * только так стекло бутылки (transmission) может его преломлять.
 * Плоскость привязана к камере, поэтому всегда закрывает кадр целиком.
 */
const VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const FRAG = /* glsl */ `
  uniform vec3  uTop;
  uniform vec3  uBottom;
  uniform vec3  uGlow;
  uniform float uTime;
  uniform vec2  uMouse;
  uniform float uScroll;

  varying vec2 vUv;

  // дешёвый мягкий шум, чтобы убрать бандинг градиента
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  void main() {
    vec2 uv = vUv;
    float g = smoothstep(0.0, 1.0, uv.y + uScroll * 0.12);

    vec3 color = mix(uBottom, uTop, g);

    // «солнце» за бутылкой, слегка следит за курсором
    vec2 sun = vec2(0.5 + uMouse.x * 0.06, 0.62 + uMouse.y * 0.05);
    float d = distance(uv * vec2(1.6, 1.0), sun * vec2(1.6, 1.0));
    float halo = smoothstep(0.62, 0.0, d);
    color = mix(color, uGlow, halo * 0.55);

    // медленные тёплые волны
    float wave = sin(uv.x * 6.0 + uTime * 0.35) * 0.5 + 0.5;
    color += wave * 0.02;

    // дизеринг
    color += (hash(uv * 1024.0) - 0.5) * 0.012;

    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`

export function Backdrop({
  top = '#ffd700',
  bottom = '#ff6b35',
  glow = '#fff1b8',
  distance = 24,
}) {
  const mesh = useRef()
  const { camera, viewport } = useThree()

  const uniforms = useMemo(
    () => ({
      uTop: { value: new THREE.Color(top) },
      uBottom: { value: new THREE.Color(bottom) },
      uGlow: { value: new THREE.Color(glow) },
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2() },
      uScroll: { value: 0 },
    }),
    [top, bottom, glow]
  )

  // размер плоскости считаем от FOV, чтобы она всегда перекрывала кадр
  const size = useMemo(() => {
    const fov = (camera.fov * Math.PI) / 180
    const h = 2 * Math.tan(fov / 2) * distance
    const w = h * (viewport.aspect || 1.7)
    return [w * 1.4, h * 1.4]
  }, [camera.fov, distance, viewport.aspect])

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1)
    uniforms.uTime.value = clock.elapsedTime
    uniforms.uMouse.value.x = damp(uniforms.uMouse.value.x, pointerState.sx, 1.5, dt)
    uniforms.uMouse.value.y = damp(uniforms.uMouse.value.y, pointerState.sy, 1.5, dt)
    uniforms.uScroll.value = damp(uniforms.uScroll.value, scrollState.hero, 2.5, dt)

    // плоскость всегда позади камеры на фиксированной дистанции
    if (mesh.current) {
      mesh.current.position.set(camera.position.x, camera.position.y, camera.position.z - distance)
    }
  })

  return (
    <mesh ref={mesh} frustumCulled={false} renderOrder={-10}>
      <planeGeometry args={size} />
      <shaderMaterial
        vertexShader={VERT}
        fragmentShader={FRAG}
        uniforms={uniforms}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  )
}

export default Backdrop
