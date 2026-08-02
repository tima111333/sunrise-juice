/**
 * Adaptive quality: определяем «вес» устройства один раз при старте,
 * дальше drei <PerformanceMonitor> может понизить уровень на лету.
 */

const PRESETS = {
  low: {
    dpr: [0.6, 1],
    particles: 400,
    slices: 5,
    bloom: true,
    dof: false,
    shadows: false,
    caustics: false,
    transmissionSamples: 2,
  },
  medium: {
    dpr: [0.8, 1.5],
    particles: 1100,
    slices: 8,
    bloom: true,
    dof: true,
    shadows: true,
    caustics: true,
    transmissionSamples: 4,
  },
  high: {
    dpr: [1, 2],
    particles: 2200,
    slices: 12,
    bloom: true,
    dof: true,
    shadows: true,
    caustics: true,
    transmissionSamples: 6,
  },
}

export function detectTier() {
  if (typeof window === 'undefined') return 'medium'

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduced) return 'low'

  const coarse = window.matchMedia('(pointer: coarse)').matches
  const cores = navigator.hardwareConcurrency || 4
  const mem = navigator.deviceMemory || 4
  const narrow = window.innerWidth < 900

  if (coarse && (cores <= 4 || mem <= 4)) return 'low'
  if (coarse || narrow || cores <= 4) return 'medium'
  if (cores >= 8 && mem >= 8) return 'high'
  return 'medium'
}

export function getPreset(tier) {
  return PRESETS[tier] ?? PRESETS.medium
}

export const QUALITY_LEVELS = Object.keys(PRESETS)
