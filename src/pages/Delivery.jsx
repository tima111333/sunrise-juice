import { Suspense, lazy, useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { uiProgress } from '../lib/state'
import styles from './Delivery.module.css'

gsap.registerPlugin(ScrollTrigger)

const DeliveryMap = lazy(() => import('../three/DeliveryMap'))
const Countdown3D = lazy(() => import('../three/Countdown3D'))

const STAGES = [
  { icon: '🧾', title: 'Заказ до 22:00', text: 'Всё, что пришло вечером, попадает в ночную смену.' },
  { icon: '🍊', title: 'Отжим в 04:15', text: 'Холодный пресс, без нагрева и концентрата.' },
  { icon: '🧴', title: 'Розлив в 05:40', text: 'Стекло, крышка, наклейка с датой и временем.' },
  { icon: '🚚', title: 'Выезд в 07:00', text: 'Машины уходят по маршрутам, курьер пишет за 15 минут.' },
  { icon: '🚪', title: 'Дверь к 10:00', text: 'Сок доезжает при +2 °C — холодовая цепь не рвётся.' },
]

export default function Delivery() {
  const root = useRef(null)
  const stagesRef = useRef(null)

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap
        .timeline({ defaults: { ease: 'power3.out' } })
        .from(`.${styles.eyebrow}`, { opacity: 0, y: 18, duration: 0.6 })
        .from(`.${styles.title}`, { opacity: 0, y: 46, duration: 0.95 }, '-=0.35')
        .from(`.${styles.lead}`, { opacity: 0, y: 24, duration: 0.8 }, '-=0.6')
        .from(`.${styles.mapBox}`, { opacity: 0, y: 60, duration: 1 }, '-=0.5')
        .from(`.${styles.timerPanel}`, { opacity: 0, y: 40, duration: 0.9 }, '-=0.7')

      /* Прокрутка этапов = продвижение по маршруту: точки загораются одна за другой. */
      ScrollTrigger.create({
        trigger: stagesRef.current,
        start: 'top 85%',
        end: 'bottom 60%',
        scrub: true,
        onUpdate: (self) => {
          uiProgress.route = self.progress
        },
      })

      /* По вертикали лента едет целиком, волна — только прозрачностью:
         так карточки на каждом кадре стоят на одном уровне. Раньше stagger
         двигал каждую по Y со своей задержкой и ряд разъезжался лесенкой. */
      const stagesReveal = {
        trigger: stagesRef.current,
        start: 'top 82%',
        once: true,
      }

      gsap.from(`.${styles.stages}`, {
        y: 70,
        duration: 0.9,
        ease: 'power3.out',
        scrollTrigger: stagesReveal,
      })

      gsap.from(`.${styles.stage}`, {
        opacity: 0,
        duration: 0.65,
        stagger: 0.09,
        ease: 'power2.out',
        scrollTrigger: stagesReveal,
      })

      const zonesReveal = { trigger: `.${styles.zones}`, start: 'top 84%', once: true }

      gsap.from(`.${styles.zones}`, {
        y: 60,
        duration: 0.9,
        ease: 'power3.out',
        scrollTrigger: zonesReveal,
      })

      gsap.from(`.${styles.zoneCard}`, {
        opacity: 0,
        duration: 0.7,
        stagger: 0.1,
        ease: 'power2.out',
        scrollTrigger: zonesReveal,
      })
    }, root)

    return () => {
      ctx.revert()
      uiProgress.route = 0
    }
  }, [])

  return (
    <div className={styles.page} ref={root}>
      <div className={styles.aura} aria-hidden="true" />

      <section className={`container ${styles.head}`}>
        <p className={styles.eyebrow}>Логистика · Москва</p>
        <h1 className={styles.title}>
          Доставка, которую
          <br />
          <span>видно на карте</span>
        </h1>
        <p className={styles.lead}>
          Каждое утро пять машин расходятся по городу. Ниже — живой маршрут одной из них
          и таймер до ближайшего выезда.
        </p>
      </section>

      <section className={`container ${styles.mapSection}`}>
        <div className={styles.mapBox}>
          <Suspense fallback={null}>
            <DeliveryMap />
          </Suspense>
          <div className={styles.mapBadge}>
            <span className={styles.live} aria-hidden="true" />
            Маршрут №3 · Центр — Хамовники
          </div>
        </div>

        <aside className={styles.timerPanel}>
          <p className={styles.timerLabel}>До ближайшей доставки</p>
          <div className={styles.timerCanvas}>
            <Suspense fallback={null}>
              <Countdown3D />
            </Suspense>
          </div>
          <div className={styles.timerUnits}>
            <span>часы</span>
            <span>минуты</span>
            <span>секунды</span>
          </div>
          <p className={styles.timerNote}>
            Машины выезжают ежедневно в 08:00. Заказ, оформленный до 22:00, попадает
            в эту же партию.
          </p>
        </aside>
      </section>

      <section className={styles.stagesSection} ref={stagesRef}>
        <div className={`container ${styles.stagesHead}`}>
          <h2 className={styles.sectionTitle}>Пять шагов от фермы до двери</h2>
          <p className={styles.sectionLead}>
            Прокручивайте — точки на карте будут загораться по мере прохождения этапов.
          </p>
        </div>

        <div className={`container ${styles.stages}`}>
          {STAGES.map((stage, i) => (
            <article key={stage.title} className={styles.stage}>
              {/* Кубик крутится на CSS: ради пяти иконок поднимать ещё один
                  WebGL-контекст не стоит, а объём читается так же. */}
              <div className={styles.cube} aria-hidden="true">
                <span className={styles.face} data-face="front">
                  {stage.icon}
                </span>
                <span className={styles.face} data-face="right">
                  {stage.icon}
                </span>
                <span className={styles.face} data-face="top">
                  {i + 1}
                </span>
              </div>
              <h3>{stage.title}</h3>
              <p>{stage.text}</p>
              <span className={styles.stageIndex}>0{i + 1}</span>
            </article>
          ))}
        </div>
      </section>

      <section className={`container ${styles.zones}`}>
        {[
          ['В пределах МКАД', 'Бесплатно от 900 ₽. Окно доставки 7:00–10:00.', 'Бесплатно'],
          ['До 15 км за МКАД', 'Химки, Реутов, Одинцово, Красногорск и соседи.', '190 ₽'],
          ['Самовывоз из цеха', 'Ленинградское шоссе, 41. С 6:30 до 11:00.', '0 ₽'],
        ].map(([title, text, price]) => (
          <article key={title} className={`${styles.zoneCard} glass`}>
            <h3>{title}</h3>
            <p>{text}</p>
            <strong>{price}</strong>
          </article>
        ))}
      </section>
    </div>
  )
}
