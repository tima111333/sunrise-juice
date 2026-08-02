import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

import BottleShowcase from '../three/BottleShowcase'
import JuiceButton from '../components/JuiceButton'
import { play } from '../lib/sound'
import { JUICES } from '../data/juices'
import styles from './Products.module.css'

gsap.registerPlugin(ScrollTrigger)

/**
 * Канвас карточки крутится только когда нужно: наведение включает
 * frameloop="always", а через 1.4 с после ухода курсора сцена снова замирает.
 * Так шесть 3D-витрин не жгут батарею.
 */
function useSpinWindow(hovered) {
  const [active, setActive] = useState(false)

  useEffect(() => {
    if (hovered) {
      setActive(true)
      return
    }
    const id = setTimeout(() => setActive(false), 1400)
    return () => clearTimeout(id)
  }, [hovered])

  return active
}

function JuiceCard({ juice, index, onOpen }) {
  const [hovered, setHovered] = useState(false)
  const active = useSpinWindow(hovered)

  return (
    <article
      className={styles.card}
      style={{ '--accent': juice.juice, '--glow': juice.glow }}
      onPointerEnter={() => {
        setHovered(true)
        // у каждого вкуса своя высота пузыря — сетка звучит как гамма
        play('bubble', { pitch: 0.8 + index * 0.12 })
      }}
      onPointerLeave={() => setHovered(false)}
      onClick={() => {
        play('pour', { length: 0.55 })
        onOpen(juice)
      }}
    >
      <div className={styles.cardGlow} aria-hidden="true" />

      <div className={styles.cardStage}>
        <BottleShowcase
          juice={juice}
          hovered={hovered}
          active={active}
          detail={hovered ? 'medium' : 'low'}
          scale={0.92}
        />
      </div>

      <div className={styles.cardBody}>
        <p className={styles.cardTagline}>{juice.tagline}</p>
        <h3 className={styles.cardName}>{juice.name}</h3>
        <div className={styles.cardMeta}>
          <span>{juice.volume}</span>
          <span>{juice.kcal} ккал / 100 мл</span>
        </div>
        <div className={styles.cardFoot}>
          <strong className={styles.price}>{juice.price} ₽</strong>
          <span className={styles.more}>Состав →</span>
        </div>
      </div>
    </article>
  )
}

function Modal({ juice, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  return (
    <motion.div
      className={styles.overlay}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      onClick={onClose}
    >
      <motion.div
        className={styles.modal}
        style={{ '--accent': juice.juice, '--glow': juice.glow }}
        initial={{ opacity: 0, y: 40, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 30, scale: 0.96 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
      >
        <button className={styles.close} onClick={onClose} aria-label="Закрыть">
          ×
        </button>

        <div className={styles.modalStage}>
          <BottleShowcase juice={juice} active spin={0.45} detail="high" scale={1.15} />
        </div>

        <div className={styles.modalInfo}>
          <p className={styles.cardTagline}>{juice.tagline}</p>
          <h2 className={styles.modalName}>{juice.name}</h2>
          <p className={styles.modalFruits}>{juice.fruits}</p>

          <div className={styles.block}>
            <h4>Состав</h4>
            <ul className={styles.list}>
              {juice.composition.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>

          <div className={styles.block}>
            <h4>В одной бутылке</h4>
            <div className={styles.vitamins}>
              {juice.vitamins.map(([name, value]) => (
                <div key={name} className={styles.vitamin}>
                  <span>{name}</span>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>
          </div>

          <div className={styles.buyRow}>
            <strong className={styles.modalPrice}>{juice.price} ₽</strong>
            <JuiceButton>В корзину</JuiceButton>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}

export default function Products() {
  const root = useRef(null)
  const [selected, setSelected] = useState(null)

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap
        .timeline({ defaults: { ease: 'power3.out' } })
        .from(`.${styles.eyebrow}`, { opacity: 0, y: 18, duration: 0.6 })
        .from(`.${styles.title}`, { opacity: 0, y: 44, duration: 0.9 }, '-=0.35')
        .from(`.${styles.lead}`, { opacity: 0, y: 26, duration: 0.8 }, '-=0.6')

      /**
       * Появление разделено на два твина, и это принципиально.
       * Вертикально сетка едет целиком, одним движением, — карточки на
       * каждом кадре стоят на одном уровне. Волна «слева направо» сделана
       * только прозрачностью. Раньше stagger двигал каждую карточку по Y со
       * своей задержкой, и ряд разъезжался лесенкой на всё время анимации.
       */
      const cardsReveal = {
        trigger: `.${styles.grid}`,
        start: 'top 80%',
        once: true,
      }

      gsap.from(`.${styles.grid}`, {
        y: 80,
        duration: 1,
        ease: 'power3.out',
        scrollTrigger: cardsReveal,
      })

      gsap.from(`.${styles.card}`, {
        opacity: 0,
        duration: 0.7,
        ease: 'power2.out',
        stagger: { each: 0.09, from: 'start' },
        scrollTrigger: cardsReveal,
      })

      const stripReveal = { trigger: `.${styles.strip}`, start: 'top 85%', once: true }

      gsap.from(`.${styles.strip}`, {
        y: 50,
        duration: 0.8,
        ease: 'power3.out',
        scrollTrigger: stripReveal,
      })

      gsap.from(`.${styles.strip} > *`, {
        opacity: 0,
        duration: 0.6,
        stagger: 0.1,
        ease: 'power2.out',
        scrollTrigger: stripReveal,
      })
    }, root)

    return () => ctx.revert()
  }, [])

  return (
    <div className={styles.page} ref={root}>
      <div className={styles.aura} aria-hidden="true" />

      <section className={`container ${styles.head}`}>
        <p className={styles.eyebrow}>Каталог · 6 вкусов</p>
        <h1 className={styles.title}>
          Наши <span>соки</span>
        </h1>
        <p className={styles.lead}>
          Каждая бутылка — отдельная 3D-витрина. Наведите курсор, чтобы разглядеть её
          со всех сторон, и откройте карточку, чтобы увидеть состав.
        </p>
      </section>

      <section className={`container ${styles.grid}`}>
        {JUICES.map((juice, i) => (
          <JuiceCard key={juice.slug} juice={juice} index={i} onOpen={setSelected} />
        ))}
      </section>

      <section className={`container ${styles.strip}`}>
        {[
          ['Набор из 6', 'Все вкусы линейки со скидкой 15% — 1 620 ₽'],
          ['Подписка', 'Три доставки в неделю, отмена в любой момент'],
          ['Возврат стекла', 'Забираем бутылки и возвращаем 30 ₽ за каждую'],
        ].map(([title, text]) => (
          <div key={title} className={`${styles.stripCard} glass`}>
            <h3>{title}</h3>
            <p>{text}</p>
          </div>
        ))}
      </section>

      <AnimatePresence>
        {selected && <Modal juice={selected} onClose={() => setSelected(null)} />}
      </AnimatePresence>
    </div>
  )
}
