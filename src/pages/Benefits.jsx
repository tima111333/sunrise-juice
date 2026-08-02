import { Suspense, lazy, useLayoutEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

import { VITAMINS, VITAMIN_C_CHART } from '../data/vitamins'
import { uiProgress } from '../lib/state'
import { play } from '../lib/sound'
import styles from './Benefits.module.css'

gsap.registerPlugin(ScrollTrigger)

const VitaminScene = lazy(() => import('../three/VitaminScene'))
const BarChart3D = lazy(() => import('../three/BarChart3D'))

export default function Benefits() {
  const root = useRef(null)
  const chartRef = useRef(null)
  const [activeId, setActiveId] = useState(null)

  const active = VITAMINS.find((v) => v.id === activeId)

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap
        .timeline({ defaults: { ease: 'power3.out' } })
        .from(`.${styles.eyebrow}`, { opacity: 0, y: 18, duration: 0.6 })
        .from(`.${styles.title}`, { opacity: 0, y: 46, duration: 0.95 }, '-=0.35')
        .from(`.${styles.lead}`, { opacity: 0, y: 24, duration: 0.8 }, '-=0.6')
        .from(`.${styles.chip}`, { opacity: 0, y: 20, duration: 0.6, stagger: 0.08 }, '-=0.5')

      /* Столбцы диаграммы растут ровно по мере проката секции. */
      ScrollTrigger.create({
        trigger: chartRef.current,
        start: 'top 80%',
        end: 'center 40%',
        scrub: true,
        onUpdate: (self) => {
          uiProgress.chart = self.progress
        },
      })

      gsap.from(`.${styles.legendRow}`, {
        opacity: 0,
        x: -40,
        duration: 0.7,
        stagger: 0.09,
        ease: 'power3.out',
        scrollTrigger: { trigger: `.${styles.legend}`, start: 'top 85%', once: true },
      })

      /* Вертикаль общая на всю сетку, волна — прозрачностью: карточки
         одного ряда не должны разъезжаться по высоте во время анимации. */
      const factsReveal = { trigger: `.${styles.facts}`, start: 'top 82%', once: true }

      gsap.from(`.${styles.facts}`, {
        y: 70,
        duration: 0.9,
        ease: 'power3.out',
        scrollTrigger: factsReveal,
      })

      gsap.from(`.${styles.factCard}`, {
        opacity: 0,
        duration: 0.7,
        stagger: 0.1,
        ease: 'power2.out',
        scrollTrigger: factsReveal,
      })
    }, root)

    return () => {
      ctx.revert()
      uiProgress.chart = 0
    }
  }, [])

  return (
    <div className={styles.page} ref={root}>
      <div className={styles.aura} aria-hidden="true" />

      <section className={`container ${styles.head}`}>
        <p className={styles.eyebrow}>Состав · что внутри</p>
        <h1 className={styles.title}>
          Польза, которую
          <br />
          <span>видно</span>
        </h1>
        <p className={styles.lead}>
          Четыре сферы — четыре вещества, ради которых сок вообще имеет смысл.
          Наведите на любую, чтобы разглядеть её ближе.
        </p>
      </section>

      {/* ---------- Сцена со сферами ---------- */}
      <section className={styles.stage}>
        <div className={styles.canvas}>
          <Suspense fallback={null}>
            <VitaminScene activeId={activeId} onHover={setActiveId} />
          </Suspense>
        </div>

        <div className={`container ${styles.chips}`}>
          {VITAMINS.map((v, i) => (
            <button
              key={v.id}
              className={`${styles.chip} ${activeId === v.id ? styles.chipActive : ''}`}
              style={{ '--c': v.color }}
              onPointerEnter={() => {
                // тот же тон, что и у соответствующей сферы
                play('ding', { pitch: 1.25 - i * 0.15 })
                setActiveId(v.id)
              }}
              onPointerLeave={() => setActiveId(null)}
              onFocus={() => setActiveId(v.id)}
              onBlur={() => setActiveId(null)}
            >
              <span className={styles.chipDot} aria-hidden="true" />
              {v.name}
            </button>
          ))}
        </div>

        <div className={`container ${styles.panelWrap}`}>
          <AnimatePresence mode="wait">
            <motion.div
              key={active?.id ?? 'idle'}
              className={styles.panel}
              style={{ '--c': active?.color ?? '#ffb066' }}
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            >
              {active ? (
                <>
                  <div className={styles.panelHead}>
                    <span className={styles.badge}>{active.short}</span>
                    <div>
                      <h3>{active.name}</h3>
                      <p className={styles.claim}>{active.claim}</p>
                    </div>
                    <div className={styles.panelValue}>
                      <strong>{active.value}</strong>
                      <span>{active.note}</span>
                    </div>
                  </div>
                  <p className={styles.panelText}>{active.text}</p>
                </>
              ) : (
                <p className={styles.idle}>
                  Наведите курсор на сферу — или на название ниже, если вы с телефона.
                </p>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* ---------- 3D-диаграмма ---------- */}
      <section className={styles.chartSection} ref={chartRef}>
        <div className={`container ${styles.chartHead}`}>
          <h2 className={styles.sectionTitle}>Сколько витамина C в бутылке</h2>
          <p className={styles.sectionLead}>
            Доля суточной нормы взрослого человека на 0.5 л сока. Столбцы растут по мере
            прокрутки — это честные цифры лаборатории, а не маркетинг.
          </p>
        </div>

        <div className={styles.chartCanvas}>
          <Suspense fallback={null}>
            <BarChart3D />
          </Suspense>
        </div>

        <div className={`container ${styles.legend}`}>
          {VITAMIN_C_CHART.map((item) => (
            <div key={item.label} className={styles.legendRow}>
              <span className={styles.legendDot} style={{ background: item.color }} />
              <span className={styles.legendLabel}>{item.label}</span>
              <span className={styles.legendBar}>
                <span style={{ width: `${(item.value / 130) * 100}%`, background: item.color }} />
              </span>
              <strong className={styles.legendValue}>{item.value}%</strong>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Факты ---------- */}
      <section className={`container ${styles.facts}`}>
        {[
          ['Витамины живут 72 часа', 'После этого срока аскорбиновая кислота распадается почти наполовину. Поэтому у нас нет полугодовых сроков хранения.'],
          ['Мякоть — это клетчатка', 'Мы не фильтруем сок до прозрачности: вместе с мякотью остаётся пектин, который замедляет усвоение сахаров.'],
          ['Сок не заменяет фрукт', 'И мы честно об этом говорим. Стакан сока — это дополнение к рациону, а не замена трём яблокам.'],
        ].map(([title, text]) => (
          <article key={title} className={styles.factCard}>
            <h3>{title}</h3>
            <p>{text}</p>
          </article>
        ))}
      </section>
    </div>
  )
}
