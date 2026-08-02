import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'

/**
 * Каустика — светящийся узор, который свет рисует, преломляясь через
 * стекло и сок. Считать честную каустику дорого, поэтому берём
 * классический трюк: анимированные складки шума, обрезанные по радиусу тени.
 */
const VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3  uColor;
  uniform float uIntensity;
  varying vec2 vUv;

  vec2 rot(vec2 p, float a) {
    float c = cos(a), s = sin(a);
    return mat2(c, -s, s, c) * p;
  }

  void main() {
    vec2 uv = (vUv - 0.5) * 2.0;
    float r = length(uv);

    vec2 p = uv * 3.2;
    float acc = 0.0;
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      vec2 q = rot(p, uTime * (0.08 + fi * 0.05) + fi * 1.7);
      q += vec2(sin(q.y * 2.0 + uTime * 0.6), cos(q.x * 2.0 - uTime * 0.5)) * 0.55;
      float band = abs(sin(q.x * 1.6) * sin(q.y * 1.6));
      acc += pow(1.0 - band, 6.0);
    }
    acc /= 3.0;

    float mask = smoothstep(1.0, 0.15, r);
    float alpha = acc * mask * uIntensity;

    gl_FragColor = vec4(uColor, clamp(alpha, 0.0, 1.0));
    #include <colorspace_fragment>
  }
`

export function CausticFloor({
  y = -1.55,
  size = 6,
  color = '#ffb347',
  intensity = 0.9,
  ...props
}) {
  const mat = useRef()
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(color) },
      uIntensity: { value: intensity },
    }),
    [color, intensity]
  )

  useFrame(({ clock }) => {
    uniforms.uTime.value = clock.elapsedTime
  })

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} {...props}>
      <planeGeometry args={[size, size]} />
      <shaderMaterial
        ref={mat}
        vertexShader={VERT}
        fragmentShader={FRAG}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </mesh>
  )
}

export default CausticFloor
