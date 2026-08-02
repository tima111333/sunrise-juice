import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { scrollState } from './state'

gsap.registerPlugin(ScrollTrigger)

let lenis = null

export function getLenis() {
  return lenis
}

/**
 * Инерционный скролл (Lenis), синхронизированный с тикером GSAP,
 * плюс «резиновый» оверскролл на границах страницы.
 */
export function useSmoothScroll() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    lenis = new Lenis({
      lerp: 0.085,
      wheelMultiplier: 1,
      smoothWheel: true,
      syncTouch: false,
    })

    const onScroll = (e) => {
      scrollState.velocity = e.velocity
      ScrollTrigger.update()
    }
    lenis.on('scroll', onScroll)

    // один общий rAF на Lenis и GSAP — иначе анимации «плывут» друг от друга
    const raf = (time) => lenis.raf(time * 1000)
    gsap.ticker.add(raf)
    gsap.ticker.lagSmoothing(0)

    return () => {
      gsap.ticker.remove(raf)
      lenis.off('scroll', onScroll)
      lenis.destroy()
      lenis = null
    }
  }, [])

  /**
   * «Резиновый» скролл. Смещение отдаём CSS-переменной --rubber-y, а не
   * transform на общей обёртке: transform создаёт containing block и сломал бы
   * position: fixed у 3D-канваса.
   */
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const proxy = { y: 0 }
    const apply = () =>
      document.documentElement.style.setProperty('--rubber-y', `${proxy.y}px`)

    let release
    let tween

    const onWheel = (e) => {
      const atTop = window.scrollY <= 0
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 1

      if (!((atTop && e.deltaY < 0) || (atBottom && e.deltaY > 0))) return

      tween?.kill()
      // затухающее сопротивление: чем дальше оттянули, тем тяжелее тянуть
      const resistance = 1 - Math.min(Math.abs(proxy.y) / 90, 0.85)
      proxy.y = gsap.utils.clamp(-90, 90, proxy.y - e.deltaY * 0.22 * resistance)
      apply()

      clearTimeout(release)
      release = setTimeout(() => {
        tween = gsap.to(proxy, {
          y: 0,
          duration: 0.7,
          ease: 'elastic.out(1, 0.45)',
          onUpdate: apply,
        })
      }, 80)
    }

    window.addEventListener('wheel', onWheel, { passive: true })
    return () => {
      clearTimeout(release)
      tween?.kill()
      window.removeEventListener('wheel', onWheel)
      document.documentElement.style.setProperty('--rubber-y', '0px')
    }
  }, [])
}

/** Сброс скролла и пересчёт триггеров при переходе между страницами. */
export function useScrollReset() {
  const { pathname } = useLocation()

  useEffect(() => {
    lenis?.scrollTo(0, { immediate: true })
    window.scrollTo(0, 0)
    scrollState.hero = 0
    scrollState.page = 0

    const id = requestAnimationFrame(() => ScrollTrigger.refresh())
    return () => cancelAnimationFrame(id)
  }, [pathname])
}
