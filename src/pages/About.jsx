import { Suspense, lazy, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { uiProgress } from '../lib/state'
import styles from './About.module.css'

gsap.registerPlugin(ScrollTrigger)

const BlenderScene = lazy(() => import('../three/BlenderScene'))

/** Один день цеха — по нему же раскручивается блендер справа. */
const STEPS = [
  {
    time: '02:00',
    title: 'Приёмка',
    text: 'Машина с ферм приходит ночью. Каждую партию пробуем на вкус до того, как она попадёт на линию: если апельсин кислит, он уезжает обратно.',
  },
  {
    time: '03:30',
    title: 'Мойка и калибровка',
    text: 'Фрукты моются в четыре воды и раскладываются по размеру. Мелкий плод даёт больше кожуры на литр — а это горечь.',
  },
  {
    time: '04:15',
    title: 'Холодный отжим',
    text: 'Пресс работает без нагрева: сок не поднимается выше +8 °C. Именно на этом шаге сохраняется до 90% витамина C.',
  },
  {
    time: '05:40',
    title: 'Розлив в стекло',
    text: 'Только стекло: оно не отдаёт запах и возвращается к нам обратно. Бутылка закрывается через 20 минут после отжима.',
  },
  {
    time: '07:00',
    title: 'Курьеры выезжают',
    text: 'Первая машина уходит в семь. К девяти сок уже стоит у кого-то на кухонном столе — ровно так, как задумано.',
  },
]

export default function About() {
  const root = useRef(null)
  const split = useRef(null)
  const [activeStep, setActiveStep] = useState(0)

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap
        .timeline({ defaults: { ease: 'power3.out' } })
        .from(`.${styles.eyebrow}`, { opacity: 0, y: 18, duration: 0.6 })
        .from(`.${styles.title}`, { opacity: 0, y: 46, duration: 0.95 }, '-=0.35')
        .from(`.${styles.lead}`, { opacity: 0, y: 24, duration: 0.8 }, '-=0.6')

      /* Прокрутка списка шагов = обороты лезвий и падающие фрукты. */
      ScrollTrigger.create({
        trigger: split.current,
        start: 'top 70%',
        end: 'bottom 85%',
        scrub: true,
        onUpdate: (self) => {
          uiProgress.blender = self.progress
        },
      })

      /* Горизонтально колонка въезжает целиком: раньше каждый шаг ехал по X
         со своей задержкой, и линия таймлайна на время анимации ломалась
         на изломы — сегменты стояли на разных x. */
      gsap.from(`.${styles.storyCol}`, {
        x: -40,
        duration: 0.9,
        ease: 'power3.out',
        scrollTrigger: { trigger: split.current, start: 'top 78%', once: true },
      })

      gsap.utils.toArray(`.${styles.step}`).forEach((el, i) => {
        gsap.from(el, {
          opacity: 0,
          duration: 0.7,
          ease: 'power2.out',
          /* иначе инлайновая непрозрачность от GSAP перебьёт .stepActive
             и подсветка активного шага работать не будет */
          clearProps: 'opacity',
          scrollTrigger: { trigger: el, start: 'top 88%', once: true },
        })

        ScrollTrigger.create({
          trigger: el,
          start: 'top 62%',
          end: 'bottom 62%',
          onToggle: (self) => self.isActive && setActiveStep(i),
        })
      })

      /* Вертикаль общая на всю сетку, волна — прозрачностью: иначе карточки
         одного ряда весь полёт стоят на разной высоте. */
      const valuesReveal = { trigger: `.${styles.values}`, start: 'top 82%', once: true }

      gsap.from(`.${styles.values}`, {
        y: 70,
        duration: 0.9,
        ease: 'power3.out',
        scrollTrigger: valuesReveal,
      })

      gsap.from(`.${styles.valueCard}`, {
        opacity: 0,
        duration: 0.7,
        stagger: 0.1,
        ease: 'power2.out',
        scrollTrigger: valuesReveal,
      })

      gsap.from(`.${styles.numberCell}`, {
        opacity: 0,
        duration: 0.7,
        stagger: 0.09,
        ease: 'power2.out',
        scrollTrigger: { trigger: `.${styles.numbers}`, start: 'top 85%', once: true },
      })
    }, root)

    return () => {
      ctx.revert()
      uiProgress.blender = 0
    }
  }, [])

  return (
    <div className={styles.page} ref={root}>
      <div className={styles.aura} aria-hidden="true" />

      <section className={`container ${styles.head}`}>
        <p className={styles.eyebrow}>Цех · Москва</p>
        <h1 className={styles.title}>
          Всё, что происходит
          <br />
          <span>до восьми утра</span>
        </h1>
        <p className={styles.lead}>
          Пока город спит, мы успеваем принять фрукты, отжать сок и закрыть бутылки.
          Прокрутите страницу — блендер справа раскрутится вместе с рассказом.
        </p>
      </section>

      <section className={`container ${styles.split}`} ref={split}>
        <div className={styles.storyCol}>
          {STEPS.map((step, i) => (
            <article
              key={step.time}
              className={`${styles.step} ${activeStep === i ? styles.stepActive : ''}`}
            >
              <div className={styles.stepTime}>{step.time}</div>
              <div className={styles.stepBody}>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </div>
              <span className={styles.stepLine} aria-hidden="true" />
            </article>
          ))}
        </div>

        <div className={styles.stickyCol}>
          <div className={styles.canvasBox}>
            <Suspense fallback={null}>
              <BlenderScene />
            </Suspense>
            <div className={styles.canvasCaption}>
              <span className={styles.rpmDot} aria-hidden="true" />
              Обороты растут вместе с прокруткой
            </div>
          </div>
        </div>
      </section>

      <section className={`container ${styles.numbers}`}>
        {[
          ['2019', 'год, когда всё началось с одной соковыжималки'],
          ['14', 'ферм-партнёров без посредников'],
          ['61 000', 'бутылок вернулось к нам на мойку'],
          ['4', 'часа от фрукта до крышки'],
        ].map(([value, label]) => (
          <div key={label} className={styles.numberCell}>
            <strong>{value}</strong>
            <span>{label}</span>
          </div>
        ))}
      </section>

      <section className={`container ${styles.values}`}>
        {[
          ['Мы не прячем срок годности', 'Три дня — и всё. Сок без консервантов не может жить дольше, и это не недостаток, а определение.'],
          ['Мы платим фермеру больше', 'Закупочная цена у нас выше рыночной на 12%. Взамен просим сорт, а не вал.'],
          ['Мы забираем стекло', 'Каждая вторая бутылка в обороте — уже не новая. Мойка обходится дороже, чем новая тара, но так правильнее.'],
        ].map(([title, text]) => (
          <article key={title} className={`${styles.valueCard} glass`}>
            <h3>{title}</h3>
            <p>{text}</p>
          </article>
        ))}
      </section>
    </div>
  )
}
