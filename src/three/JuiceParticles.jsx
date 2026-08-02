import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { pointerState, scrollState, damp } from '../lib/state'
import { dropletTexture } from './textures'

/**
 * «Соковый дождь»: капли и мелкие частицы фруктов.
 * Вся анимация живёт в вершинном шейдере — CPU не трогает 2000+ точек,
 * а курсор влияет на них через сглаженный (lerp) уником, поэтому облако
 * тянется за мышью с приятной задержкой.
 */
const VERT = /* glsl */ `
  uniform float uTime;
  uniform float uScroll;
  uniform vec2  uMouse;
  uniform float uSize;
  uniform float uRangeY;

  attribute float aSize;
  attribute float aPhase;
  attribute float aDepth;   // 0 — далеко (медленно), 1 — близко (быстро)
  attribute float aFall;

  varying float vPhase;
  varying float vDepth;

  void main() {
    vec3 p = position;

    // падение капли с зацикливанием по высоте
    float fall = mod(p.y - uTime * aFall * 0.55 + uRangeY * 0.5, uRangeY) - uRangeY * 0.5;
    p.y = fall;

    // покачивание в стороны
    p.x += sin(uTime * 0.5 + aPhase) * 0.22 * aDepth;
    p.z += cos(uTime * 0.4 + aPhase * 1.7) * 0.18 * aDepth;

    // параллакс от курсора: ближние слои реагируют сильнее
    p.x += uMouse.x * (0.35 + aDepth * 1.35);
    p.y += uMouse.y * (0.25 + aDepth * 0.95);

    // параллакс от скролла
    p.y += uScroll * (0.6 + aDepth * 2.4);

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * aSize * (1.0 + aDepth) * (300.0 / -mv.z);

    vPhase = aPhase;
    vDepth = aDepth;
  }
`

const FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec3 uColorA;
  uniform vec3 uColorB;

  varying float vPhase;
  varying float vDepth;

  void main() {
    vec4 tex = texture2D(uMap, gl_PointCoord);
    if (tex.a < 0.02) discard;

    vec3 color = mix(uColorA, uColorB, fract(vPhase * 0.15));
    float alpha = tex.a * (0.35 + vDepth * 0.55);

    gl_FragColor = vec4(color * (0.75 + vDepth * 0.5), alpha);
    #include <colorspace_fragment>
  }
`

export function JuiceParticles({
  count = 1200,
  area = [14, 12, 8],
  size = 26,
  colorA = '#ff6b35',
  colorB = '#ffd700',
}) {
  const points = useRef()
  const map = useMemo(() => dropletTexture(), [])
  const [rangeX, rangeY, rangeZ] = area

  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const pos = new Float32Array(count * 3)
    const sizes = new Float32Array(count)
    const phases = new Float32Array(count)
    const depths = new Float32Array(count)
    const falls = new Float32Array(count)

    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * rangeX
      pos[i * 3 + 1] = (Math.random() - 0.5) * rangeY
      pos[i * 3 + 2] = (Math.random() - 0.5) * rangeZ - 1.5

      const depth = Math.pow(Math.random(), 1.6)
      depths[i] = depth
      sizes[i] = 0.35 + Math.random() * 0.9
      phases[i] = Math.random() * Math.PI * 2
      falls[i] = 0.3 + Math.random() * 1.2
    }

    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1))
    g.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1))
    g.setAttribute('aDepth', new THREE.BufferAttribute(depths, 1))
    g.setAttribute('aFall', new THREE.BufferAttribute(falls, 1))
    return g
  }, [count, rangeX, rangeY, rangeZ])

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uMouse: { value: new THREE.Vector2() },
      uSize: { value: size },
      uRangeY: { value: rangeY },
      uMap: { value: map },
      uColorA: { value: new THREE.Color(colorA) },
      uColorB: { value: new THREE.Color(colorB) },
    }),
    [size, rangeY, map, colorA, colorB]
  )

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1)
    uniforms.uTime.value += dt

    // капли догоняют курсор с задержкой — тот самый «шлейф»
    const m = uniforms.uMouse.value
    m.x = damp(m.x, pointerState.sx, 2.2, dt)
    m.y = damp(m.y, pointerState.sy, 1.8, dt)

    uniforms.uScroll.value = damp(uniforms.uScroll.value, scrollState.hero, 3, dt)
  })

  return (
    <points ref={points} geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        vertexShader={VERT}
        fragmentShader={FRAG}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.NormalBlending}
      />
    </points>
  )
}

export default JuiceParticles
