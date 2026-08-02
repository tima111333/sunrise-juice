import { Suspense, lazy, useLayoutEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

import { scrollState } from '../lib/state'
import { play } from '../lib/sound'
import styles from './Home.module.css'

gsap.registerPlugin(ScrollTrigger)

/* three.js + r3f + postprocessing грузятся отдельным чанком: текст первого
   экрана не должен ждать три четверти мегабайта 3D-движка. */
const HeroCanvas = lazy(() => import('../three/HeroCanvas'))

const FEATURES = [
  {
    title: 'Холодный отжим',
    text: 'Никакого нагрева: фрукт отдаёт сок под давлением, сохраняя витамины и вкус.',
    icon: '🍊',
  },
  {
    title: '0% концентрата',
    text: 'В бутылке только то, что выросло на солнце. Ни сахара, ни воды, ни консервантов.',
    icon: '💧',
  },
  {
    title: 'Утро за 90 минут',
    text: 'Отжимаем ночью, привозим к завтраку. Срок жизни сока — три дня, и мы это ценим.',
    icon: '⏱️',
  },
]

export default function Home() {
  const root = useRef(null)
  const heroScroll = useRef(null)

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      /* ---- Интро: заголовок и стеклянный блок собираются на экране ---- */
      gsap
        .timeline({ defaults: { ease: 'power3.out' } })
        .from(`.${styles.titleRow}`, {
          yPercent: 45,
          opacity: 0,
          duration: 1.1,
          stagger: 0.12,
        })
        .from(
          `.${styles.glassCard}`,
          { y: 40, opacity: 0, duration: 0.9 },
          '-=0.65'
        )
        .from(
          `.${styles.heroActions} > *`,
          { y: 24, opacity: 0, duration: 0.7, stagger: 0.1 },
          '-=0.55'
        )
        .from(`.${styles.scrollHint}`, { opacity: 0, duration: 0.6 }, '-=0.3')

      /* ---- Главный триггер: прогресс отъезда бутылки ----
         GSAP только пишет число, интерполяцию камеры делает useFrame. */
      ScrollTrigger.create({
        trigger: heroScroll.current,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        onUpdate: (self) => {
          scrollState.hero = self.progress
        },
      })

      /* ---- Текст hero уходит вверх, пока бутылка уезжает вправо ---- */
      gsap.to(`.${styles.heroText}`, {
        yPercent: -18,
        opacity: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: heroScroll.current,
          start: 'top top',
          end: '55% bottom',
          scrub: true,
        },
      })

      /* ---- Появления блоков: fadeIn / slideUp / scaleIn ---- */
      const presets = {
        fade: { opacity: 0 },
        up: { opacity: 0, y: 70 },
        scale: { opacity: 0, scale: 0.88 },
        left: { opacity: 0, x: -70 },
      }

      gsap.utils.toArray('[data-reveal]').forEach((el) => {
        const kind = el.dataset.reveal || 'up'
        gsap.from(el, {
          ...presets[kind],
          duration: 1,
          ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 85%', once: true },
        })
      })

      /* ---- Сетка преимуществ: вертикаль общая, волна — прозрачностью ----
         Иначе карточки одного ряда весь полёт стоят на разной высоте. */
      const featuresReveal = {
        trigger: `.${styles.features}`,
        start: 'top 78%',
        once: true,
      }

      gsap.from(`.${styles.featureGrid}`, {
        y: 80,
        duration: 0.9,
        ease: 'power3.out',
        scrollTrigger: featuresReveal,
      })

      gsap.from(`.${styles.featureCard}`, {
        opacity: 0,
        duration: 0.7,
        ease: 'power2.out',
        stagger: 0.1,
        scrollTrigger: featuresReveal,
      })

      /* ---- Прогресс всей страницы (для параллакса фона) ---- */
      ScrollTrigger.create({
        trigger: root.current,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        onUpdate: (self) => {
          scrollState.page = self.progress
        },
      })
    }, root)

    return () => {
      ctx.revert()
      scrollState.hero = 0
    }
  }, [])

  return (
    <div className={styles.page} ref={root}>
      {/* Подложка того же градиента, что рисует сцена: пока 3D-чанк летит по
          сети, светлый текст hero уже лежит на оранжевом, а не на кремовом
          фоне страницы. Канвас непрозрачный и перекроет её, когда появится. */}
      <div className={styles.heroFallback} aria-hidden="true" />

      <Suspense fallback={null}>
        <HeroCanvas />
      </Suspense>

      <div className={styles.content}>
        {/* Высокий блок задаёт «длину» анимации отъезда бутылки */}
        <section className={styles.heroScroll} ref={heroScroll}>
          <div className={styles.heroSticky}>
            <div className={`container ${styles.heroInner}`}>
              <div className={styles.heroText}>
                <h1 className={styles.title}>
                  <span className={styles.titleRow}>
                    <span className={styles.titleGlow} aria-hidden="true">
                      SUNRISE
                    </span>
                    <span className={styles.titleLine}>SUNRISE</span>
                  </span>
                  <span className={styles.titleRow}>
                    <span className={styles.titleGlow} aria-hidden="true">
                      JUICE
                    </span>
                    <span className={styles.titleLine}>JUICE</span>
                  </span>
                </h1>

                <div className={styles.glassCard}>
                  <p className={styles.subtitle}>Вкус, который пробуждает</p>
                  <p className={styles.subtext}>
                    Свежевыжатые соки из фруктов, собранных вчера. Отжим ночью — доставка
                    к завтраку.
                  </p>
                </div>

                <div className={styles.heroActions}>
                  <Link
                    to="/products"
                    className={styles.primaryBtn}
                    onPointerEnter={() => play('bubble', { pitch: 1.3 })}
                  >
                    Попробовать
                    <span className={styles.btnGlow} aria-hidden="true" />
                  </Link>
                  <Link to="/benefits" className={styles.ghostBtn}>
                    Чем полезно
                  </Link>
                </div>
              </div>
            </div>

            <div className={styles.scrollHint}>
              <span>Листайте вниз</span>
              <span className={styles.straw} aria-hidden="true" />
            </div>
          </div>
        </section>

        {/* Контент, который открывается по мере отъезда бутылки */}
        <section className={`container ${styles.features}`}>
          <p className={styles.eyebrow} data-reveal="fade">
            Почему SUNRISE
          </p>
          <h2 className={styles.sectionTitle} data-reveal="up">
            Сок, у которого
            <br />
            есть срок годности
          </h2>

          <div className={styles.featureGrid}>
            {FEATURES.map((f) => (
              <article key={f.title} className={`${styles.featureCard} glass`}>
                <span className={styles.featureIcon} aria-hidden="true">
                  {f.icon}
                </span>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className={`container ${styles.stats}`} data-reveal="scale">
          <div className={`${styles.statsInner} glass`}>
            {[
              ['6', 'вкусов в линейке'],
              ['90', 'минут от отжима до двери'],
              ['0', 'граммов добавленного сахара'],
              ['3', 'дня — и ни днём больше'],
            ].map(([value, label]) => (
              <div key={label} className={styles.stat}>
                <strong>{value}</strong>
                <span>{label}</span>
              </div>
            ))}
          </div>
        </section>

        <section className={`container ${styles.cta}`} data-reveal="up">
          <h2 className={styles.sectionTitle}>Начните утро с апельсина</h2>
          <p className={styles.ctaText}>
            Соберите свой набор из шести вкусов — привезём завтра к 8:00.
          </p>
          <Link
            to="/products"
            className={styles.primaryBtn}
            onPointerEnter={() => play('bubble', { pitch: 1.1 })}
          >
            Смотреть соки
            <span className={styles.btnGlow} aria-hidden="true" />
          </Link>
        </section>
      </div>
    </div>
  )
}
