/**
 * Звуковой движок сайта.
 *
 * Все звуки синтезируются на Web Audio — ни одного mp3 в репозитории.
 * Это не аскетизм ради аскетизма: пара секунд бульканья в приличном качестве
 * весит больше, чем весь JS-бандл страницы, а тут звук занимает ноль байт
 * и настраивается параметром (высота пузыря зависит от того, на что навели).
 *
 * Политика автовоспроизведения: AudioContext создаётся только после первого
 * жеста пользователя. До этого play() молча выходит — браузер всё равно бы
 * заблокировал звук, а «повисший» suspended-контекст потом даёт щелчки.
 */

const STORAGE_KEY = 'sunrise-sound'
const MASTER_VOLUME = 0.16

let ctx = null
let master = null
let noiseBuffer = null
let unlocked = false

const listeners = new Set()
const lastPlayed = new Map()

/* ---------- Состояние вкл/выкл ---------- */

let enabled = (() => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved === null ? true : saved === 'on'
  } catch {
    return true
  }
})()

export const isSoundEnabled = () => enabled

export function setSoundEnabled(value) {
  enabled = value
  try {
    localStorage.setItem(STORAGE_KEY, value ? 'on' : 'off')
  } catch {
    /* приватный режим — просто не запоминаем выбор */
  }
  if (!value && ctx) {
    // мгновенно глушим всё, что сейчас звучит
    master.gain.cancelScheduledValues(ctx.currentTime)
    master.gain.setValueAtTime(0, ctx.currentTime)
  } else if (value && master) {
    master.gain.setValueAtTime(MASTER_VOLUME, ctx.currentTime)
  }
  listeners.forEach((fn) => fn())
}

export function toggleSound() {
  setSoundEnabled(!enabled)
  if (enabled) play('pop')
}

export function subscribeSound(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

/* ---------- Инициализация ---------- */

function createContext() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext
  if (!AudioCtx) return false

  ctx = new AudioCtx()

  master = ctx.createGain()
  master.gain.value = enabled ? MASTER_VOLUME : 0

  // компрессор держит громкость в узде, если несколько звуков наложились
  const comp = ctx.createDynamicsCompressor()
  comp.threshold.value = -18
  comp.ratio.value = 6
  comp.attack.value = 0.003
  comp.release.value = 0.2

  master.connect(comp).connect(ctx.destination)

  // шум для «наливания» — генерим один раз и переиспользуем
  const len = Math.floor(ctx.sampleRate * 1.2)
  noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate)
  const data = noiseBuffer.getChannelData(0)
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1

  return true
}

/** Разблокировка по первому жесту: клик, тап или клавиша. */
export function initSound() {
  if (typeof window === 'undefined' || unlocked) return

  const unlock = () => {
    if (unlocked) return
    unlocked = createContext()
    if (ctx?.state === 'suspended') ctx.resume()
    window.removeEventListener('pointerdown', unlock)
    window.removeEventListener('keydown', unlock)
    window.removeEventListener('touchstart', unlock)
  }

  window.addEventListener('pointerdown', unlock, { passive: true })
  window.addEventListener('keydown', unlock)
  window.addEventListener('touchstart', unlock, { passive: true })

  return () => {
    window.removeEventListener('pointerdown', unlock)
    window.removeEventListener('keydown', unlock)
    window.removeEventListener('touchstart', unlock)
  }
}

/* ---------- Синтез ---------- */

const EPS = 0.0001

/** Пузырёк: синус с быстрым подъёмом высоты — узнаваемое «блюп». */
function bubble(t, { pitch = 1, gain = 1, length = 0.16 } = {}) {
  const osc = ctx.createOscillator()
  const g = ctx.createGain()

  const f0 = 300 * pitch
  osc.type = 'sine'
  osc.frequency.setValueAtTime(f0, t)
  osc.frequency.exponentialRampToValueAtTime(f0 * 2.8, t + length * 0.6)

  g.gain.setValueAtTime(EPS, t)
  g.gain.exponentialRampToValueAtTime(0.9 * gain, t + 0.008)
  g.gain.exponentialRampToValueAtTime(EPS, t + length)

  osc.connect(g).connect(master)
  osc.start(t)
  osc.stop(t + length + 0.02)
}

/** Наливание: полосовой шум с плывущей частотой плюс редкие пузыри. */
function pour(t, { length = 0.7, gain = 1 } = {}) {
  const src = ctx.createBufferSource()
  src.buffer = noiseBuffer
  src.loop = true

  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.Q.value = 1.6
  band.frequency.setValueAtTime(700, t)
  band.frequency.exponentialRampToValueAtTime(2400, t + length * 0.7)
  band.frequency.exponentialRampToValueAtTime(1100, t + length)

  const g = ctx.createGain()
  g.gain.setValueAtTime(EPS, t)
  g.gain.exponentialRampToValueAtTime(0.5 * gain, t + 0.06)
  g.gain.setValueAtTime(0.5 * gain, t + length * 0.65)
  g.gain.exponentialRampToValueAtTime(EPS, t + length)

  src.connect(band).connect(g).connect(master)
  src.start(t)
  src.stop(t + length + 0.05)

  // струя, попадая в стакан, булькает
  for (let i = 0; i < 3; i++) {
    bubble(t + 0.12 + i * 0.14 + Math.random() * 0.06, {
      pitch: 0.8 + Math.random() * 0.7,
      gain: 0.35,
      length: 0.12,
    })
  }
}

/** Чистый тон с обертоном — для витаминных сфер. */
function ding(t, { pitch = 1, gain = 1 } = {}) {
  const base = 520 * pitch
  ;[
    [base, 0.9],
    [base * 1.5, 0.35],
    [base * 2, 0.18],
  ].forEach(([freq, level], i) => {
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = i === 0 ? 'sine' : 'triangle'
    osc.frequency.setValueAtTime(freq, t)

    g.gain.setValueAtTime(EPS, t)
    g.gain.exponentialRampToValueAtTime(level * gain, t + 0.01)
    g.gain.exponentialRampToValueAtTime(EPS, t + 0.42)

    osc.connect(g).connect(master)
    osc.start(t)
    osc.stop(t + 0.45)
  })
}

/** Короткий сухой щелчок для интерфейса. */
function pop(t, { pitch = 1, gain = 1 } = {}) {
  const osc = ctx.createOscillator()
  const g = ctx.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(760 * pitch, t)
  osc.frequency.exponentialRampToValueAtTime(320 * pitch, t + 0.06)

  g.gain.setValueAtTime(EPS, t)
  g.gain.exponentialRampToValueAtTime(0.6 * gain, t + 0.004)
  g.gain.exponentialRampToValueAtTime(EPS, t + 0.08)

  osc.connect(g).connect(master)
  osc.start(t)
  osc.stop(t + 0.1)
}

const VOICES = { bubble, pour, ding, pop }

/** Минимальный интервал между повторами, мс — иначе быстрый проход
    курсором по сетке карточек превращается в пулемётную очередь. */
const THROTTLE = { bubble: 90, pour: 400, ding: 110, pop: 60 }

export function play(name, options = {}) {
  if (!enabled || !unlocked || !ctx) return

  const now = performance.now()
  const last = lastPlayed.get(name) ?? 0
  if (now - last < (THROTTLE[name] ?? 80)) return
  lastPlayed.set(name, now)

  if (ctx.state === 'suspended') ctx.resume()

  const voice = VOICES[name]
  if (voice) voice(ctx.currentTime + 0.001, options)
}
