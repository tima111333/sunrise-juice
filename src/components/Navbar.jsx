import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { toggleSound } from '../lib/sound'
import { useSoundEnabled } from '../lib/useSound'
import styles from './Navbar.module.css'

const LINKS = [
  { to: '/', label: 'Главная' },
  { to: '/products', label: 'Наши соки' },
  { to: '/benefits', label: 'Польза' },
  { to: '/about', label: 'О нас' },
  { to: '/delivery', label: 'Доставка' },
]

export function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const soundOn = useSoundEnabled()

  useEffect(() => setOpen(false), [pathname])

  useEffect(() => {
    let raf = 0
    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => setScrolled(window.scrollY > 40))
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  /* «Польза» — единственная тёмная страница, на ней меню инвертируется. */
  const dark = pathname === '/benefits'

  return (
    <header
      className={`${styles.header} ${scrolled ? styles.solid : ''} ${
        dark ? styles.dark : ''
      }`}
    >
      <nav className={styles.inner}>
        <NavLink to="/" className={styles.logo} aria-label="SUNRISE JUICE — на главную">
          <span className={styles.logoMark} aria-hidden="true" />
          <span className={styles.logoText}>
            SUNRISE<span>JUICE</span>
          </span>
        </NavLink>

        <ul className={styles.links}>
          {LINKS.map((link) => (
            <li key={link.to}>
              <NavLink
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  `${styles.link} ${isActive ? styles.active : ''}`
                }
              >
                {link.label}
                <span className={styles.dot} aria-hidden="true" />
              </NavLink>
            </li>
          ))}
        </ul>

        <button
          className={`${styles.sound} ${soundOn ? styles.soundOn : ''}`}
          onClick={toggleSound}
          aria-pressed={soundOn}
          aria-label={soundOn ? 'Выключить звук' : 'Включить звук'}
          title={soundOn ? 'Выключить звук' : 'Включить звук'}
        >
          <span className={styles.speaker} aria-hidden="true" />
          <span className={styles.waves} aria-hidden="true">
            <i />
            <i />
          </span>
        </button>

        <button
          className={`${styles.burger} ${open ? styles.burgerOpen : ''}`}
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={open ? 'Закрыть меню' : 'Открыть меню'}
        >
          <span />
          <span />
          <span />
        </button>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            className={styles.mobile}
            initial={{ opacity: 0, y: -18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -18 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          >
            <ul>
              {LINKS.map((link, i) => (
                <motion.li
                  key={link.to}
                  initial={{ opacity: 0, x: -24 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.05 + i * 0.06, duration: 0.4 }}
                >
                  <NavLink
                    to={link.to}
                    end={link.to === '/'}
                    className={({ isActive }) =>
                      `${styles.mobileLink} ${isActive ? styles.active : ''}`
                    }
                  >
                    {link.label}
                  </NavLink>
                </motion.li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}

export default Navbar
