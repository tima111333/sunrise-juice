/**
 * Общее мутируемое состояние между DOM-миром (GSAP/Lenis) и 3D-миром (useFrame).
 *
 * Осознанно НЕ используем React-стейт: скролл и курсор меняются каждый кадр,
 * а ре-рендер R3F-дерева 60 раз в секунду убил бы производительность.
 * GSAP пишет сюда, useFrame читает и интерполирует.
 */

export const scrollState = {
  /** Прогресс скролла hero-секции, 0..1 */
  hero: 0,
  /** Прогресс скролла всей страницы, 0..1 */
  page: 0,
  /** Мгновенная скорость скролла (px/кадр), для «инерции» частиц */
  velocity: 0,
}

export const pointerState = {
  /** Нормализованные координаты курсора, -1..1 */
  x: 0,
  y: 0,
  /** Сглаженные через lerp координаты — за ними тянутся частицы */
  sx: 0,
  sy: 0,
  /** Мировые координаты курсора на плоскости z = 0 */
  wx: 0,
  wy: 0,
  active: false,
}

/**
 * Прогресс отдельных секций (0..1). ScrollTrigger пишет сюда, useFrame читает —
 * та же схема, что и со scrollState, но для локальных сцен на внутренних страницах.
 */
export const uiProgress = {
  chart: 0,
  blender: 0,
  route: 0,
}

export const lerp = (a, b, t) => a + (b - a) * t

/** Кадронезависимый lerp: одинаковая скорость при 60 и 144 Гц */
export const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt))

export const clamp = (v, min, max) => Math.min(max, Math.max(min, v))

/** t в [0,1] -> плавная S-кривая */
export const smoothstep = (t) => {
  const x = clamp(t, 0, 1)
  return x * x * (3 - 2 * x)
}
