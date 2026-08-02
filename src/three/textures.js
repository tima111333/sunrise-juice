import * as THREE from 'three'

/**
 * Процедурные текстуры на canvas — никаких внешних ассетов,
 * значит нечего ждать при первой загрузке.
 * Все результаты кэшируются: текстура создаётся один раз на страницу.
 */
const cache = new Map()

const memo = (key, factory) => {
  if (!cache.has(key)) cache.set(key, factory())
  return cache.get(key)
}

function canvas(size) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  return [c, c.getContext('2d')]
}

/** Долька цитруса: кожура, альбедо, сегменты мякоти, прожилки. */
export function orangeSliceTexture(palette = {}) {
  const {
    rind = '#ff8c1a',
    rindInner = '#ffd9a0',
    flesh = '#ff9f2e',
    fleshLight = '#ffc76b',
    key = 'orange',
  } = palette

  return memo(`slice-${key}`, () => {
    const S = 512
    const [c, ctx] = canvas(S)
    const cx = S / 2
    const R = S / 2 - 4

    ctx.clearRect(0, 0, S, S)

    // кожура
    ctx.fillStyle = rind
    ctx.beginPath()
    ctx.arc(cx, cx, R, 0, Math.PI * 2)
    ctx.fill()

    // белый слой (альбедо)
    ctx.fillStyle = rindInner
    ctx.beginPath()
    ctx.arc(cx, cx, R * 0.92, 0, Math.PI * 2)
    ctx.fill()

    // сегменты
    const segments = 9
    const gap = 0.045
    for (let i = 0; i < segments; i++) {
      const a0 = (i / segments) * Math.PI * 2 + gap
      const a1 = ((i + 1) / segments) * Math.PI * 2 - gap

      const grad = ctx.createRadialGradient(cx, cx, R * 0.08, cx, cx, R * 0.85)
      grad.addColorStop(0, fleshLight)
      grad.addColorStop(1, flesh)

      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.moveTo(cx, cx)
      ctx.arc(cx, cx, R * 0.84, a0, a1)
      ctx.closePath()
      ctx.fill()

      // прожилки внутри дольки
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'
      ctx.lineWidth = 1.5
      for (let j = 0; j < 5; j++) {
        const a = a0 + ((a1 - a0) * (j + 1)) / 6
        ctx.beginPath()
        ctx.moveTo(cx + Math.cos(a) * R * 0.1, cx + Math.sin(a) * R * 0.1)
        ctx.lineTo(cx + Math.cos(a) * R * 0.8, cx + Math.sin(a) * R * 0.8)
        ctx.stroke()
      }
    }

    // сердцевина
    ctx.fillStyle = rindInner
    ctx.beginPath()
    ctx.arc(cx, cx, R * 0.09, 0, Math.PI * 2)
    ctx.fill()

    // блик
    const shine = ctx.createRadialGradient(cx * 0.7, cx * 0.65, 0, cx * 0.7, cx * 0.65, R * 0.7)
    shine.addColorStop(0, 'rgba(255,255,255,0.45)')
    shine.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = shine
    ctx.beginPath()
    ctx.arc(cx, cx, R, 0, Math.PI * 2)
    ctx.fill()

    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 4
    return tex
  })
}

/** Этикетка бутылки: бренд, вкус, объём. */
export function labelTexture({
  title = 'SUNRISE',
  subtitle = 'FRESH ORANGE',
  volume = '0.5 L',
  accent = '#ff6b35',
} = {}) {
  return memo(`label-${title}-${subtitle}`, () => {
    const W = 1024
    const H = 512
    const c = document.createElement('canvas')
    c.width = W
    c.height = H
    const ctx = c.getContext('2d')

    ctx.clearRect(0, 0, W, H)

    // молочная подложка этикетки
    const bg = ctx.createLinearGradient(0, 0, 0, H)
    bg.addColorStop(0, 'rgba(255,252,245,0.96)')
    bg.addColorStop(1, 'rgba(255,236,209,0.96)')
    ctx.fillStyle = bg
    ctx.fillRect(0, 40, W, H - 80)

    // акцентные полосы
    ctx.fillStyle = accent
    ctx.fillRect(0, 40, W, 14)
    ctx.fillRect(0, H - 54, W, 14)

    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    // солнце
    ctx.strokeStyle = accent
    ctx.lineWidth = 8
    ctx.beginPath()
    ctx.arc(W / 2, 168, 40, 0, Math.PI * 2)
    ctx.stroke()
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2
      ctx.beginPath()
      ctx.moveTo(W / 2 + Math.cos(a) * 54, 168 + Math.sin(a) * 54)
      ctx.lineTo(W / 2 + Math.cos(a) * 70, 168 + Math.sin(a) * 70)
      ctx.stroke()
    }

    ctx.fillStyle = '#2d1b00'
    ctx.font = '900 96px Unbounded, Arial Black, sans-serif'
    ctx.fillText(title, W / 2, 290)

    ctx.fillStyle = accent
    ctx.font = '700 40px Manrope, Arial, sans-serif'
    ctx.fillText(subtitle, W / 2, 358)

    ctx.fillStyle = 'rgba(45,27,0,0.55)'
    ctx.font = '600 30px Manrope, Arial, sans-serif'
    ctx.fillText(`100% ОТЖИМ  •  ${volume}`, W / 2, 412)

    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 8
    return tex
  })
}

/** Радиальный градиент — подложка, которую преломляет стекло в карточках. */
export function radialGradientTexture(inner = '#ffd9a0', outer = '#ffffff') {
  return memo(`radial-${inner}-${outer}`, () => {
    const S = 256
    const [c, ctx] = canvas(S)
    const g = ctx.createRadialGradient(S / 2, S * 0.42, 4, S / 2, S / 2, S * 0.62)
    g.addColorStop(0, inner)
    g.addColorStop(1, outer)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, S, S)

    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  })
}

/** Цифры таймера: рисуем на canvas, чтобы не тащить шрифт для Text3D. */
export function digitTexture(char, { color = '#2d1b00', accent = '#ff6b35' } = {}) {
  return memo(`digit-${char}-${color}`, () => {
    const W = 256
    const H = 320
    const c = document.createElement('canvas')
    c.width = W
    c.height = H
    const ctx = c.getContext('2d')

    const bg = ctx.createLinearGradient(0, 0, 0, H)
    bg.addColorStop(0, '#fffaf0')
    bg.addColorStop(1, '#ffe6c4')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, W, H)

    // линия «перекидного» табло
    ctx.strokeStyle = 'rgba(45,27,0,0.16)'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(0, H / 2)
    ctx.lineTo(W, H / 2)
    ctx.stroke()

    ctx.fillStyle = color
    ctx.font = '900 210px Unbounded, Arial Black, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(String(char), W / 2, H / 2 + 6)

    ctx.fillStyle = accent
    ctx.fillRect(0, H - 10, W, 10)

    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 4
    return tex
  })
}

/**
 * Короткая надпись на прозрачном фоне — заменяет Text3D там, где нужен
 * текст в сцене. Так мы не тянем шрифт-JSON и не зависим от сети.
 */
export function captionTexture(text, { color = '#fffaf0', size = 96, bold = 800 } = {}) {
  return memo(`caption-${text}-${color}-${size}`, () => {
    const pad = 24
    const probe = document.createElement('canvas').getContext('2d')
    probe.font = `${bold} ${size}px Unbounded, Arial, sans-serif`
    const w = Math.ceil(probe.measureText(String(text)).width) + pad * 2
    const h = Math.ceil(size * 1.5)

    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const ctx = c.getContext('2d')
    ctx.font = `${bold} ${size}px Unbounded, Arial, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = color
    ctx.fillText(String(text), w / 2, h / 2)

    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 8
    tex.userData.aspect = w / h
    return tex
  })
}

/** Условная карта города: кварталы, сетка улиц и река. */
export function cityMapTexture() {
  return memo('city-map', () => {
    const W = 1024
    const H = 640
    const c = document.createElement('canvas')
    c.width = W
    c.height = H
    const ctx = c.getContext('2d')

    /* Подложка тёмная: на кремовой оранжевый маршрут, светящиеся точки и
       фары грузовика полностью терялись — контраста почти не было. */
    const bg = ctx.createLinearGradient(0, 0, W, H)
    bg.addColorStop(0, '#3a2a18')
    bg.addColorStop(1, '#241a0e')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, W, H)

    // кварталы
    ctx.fillStyle = 'rgba(255, 218, 170, 0.09)'
    const rng = (seed) => {
      let s = seed
      return () => ((s = (s * 16807) % 2147483647) / 2147483647)
    }
    const rand = rng(7)
    for (let i = 0; i < 46; i++) {
      const w = 40 + rand() * 110
      const h = 30 + rand() * 90
      ctx.fillRect(rand() * (W - w), rand() * (H - h), w, h)
    }

    // сетка улиц
    ctx.strokeStyle = 'rgba(255, 170, 100, 0.16)'
    ctx.lineWidth = 2
    for (let x = 0; x <= W; x += 64) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, H)
      ctx.stroke()
    }
    for (let y = 0; y <= H; y += 64) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(W, y)
      ctx.stroke()
    }

    // река
    ctx.strokeStyle = 'rgba(90, 160, 200, 0.45)'
    ctx.lineWidth = 34
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(-20, H * 0.72)
    ctx.bezierCurveTo(W * 0.3, H * 0.55, W * 0.55, H * 0.95, W + 20, H * 0.66)
    ctx.stroke()

    // кольцевая
    ctx.strokeStyle = 'rgba(255, 138, 66, 0.42)'
    ctx.lineWidth = 6
    ctx.beginPath()
    ctx.ellipse(W / 2, H / 2, W * 0.38, H * 0.38, 0, 0, Math.PI * 2)
    ctx.stroke()

    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 8
    return tex
  })
}

/** Пунктир, который «бежит» по маршруту доставки. */
export function dashTexture() {
  return memo('dash', () => {
    const W = 128
    const H = 16
    const c = document.createElement('canvas')
    c.width = W
    c.height = H
    const ctx = c.getContext('2d')
    ctx.fillStyle = '#ff6b35'
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = '#ffe9a8'
    ctx.fillRect(0, 0, W * 0.45, H)

    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.wrapS = THREE.RepeatWrapping
    tex.wrapT = THREE.RepeatWrapping
    tex.repeat.set(24, 1)
    return tex
  })
}

/** Мягкая круглая капля с бликом — спрайт для системы частиц. */
export function dropletTexture() {
  return memo('droplet', () => {
    const S = 128
    const [c, ctx] = canvas(S)
    const g = ctx.createRadialGradient(S * 0.42, S * 0.38, 2, S / 2, S / 2, S / 2)
    g.addColorStop(0, 'rgba(255,255,255,0.95)')
    g.addColorStop(0.35, 'rgba(255,196,90,0.85)')
    g.addColorStop(0.75, 'rgba(255,107,53,0.35)')
    g.addColorStop(1, 'rgba(255,107,53,0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2)
    ctx.fill()

    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  })
}

export function disposeTextureCache() {
  cache.forEach((t) => t.dispose?.())
  cache.clear()
}
