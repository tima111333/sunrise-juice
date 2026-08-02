import { Suspense, lazy, useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { toggleSound } from '../lib/sound'
import { useSoundEnabled } from '../lib/useSound'
import { prefetchRoute } from '../lib/routes'
import styles from './Navbar.module.css'

const MobileMenu = lazy(() => import('./MobileMenu'))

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
  /* Чанк меню подтягиваем при первом открытии, а не при загрузке страницы. */
  const [menuLoaded, setMenuLoaded] = useState(false)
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
                /* пока курсор идёт от ссылки до клика, чанк страницы
                   обычно успевает догрузиться — переход кажется мгновенным */
                onPointerEnter={() => prefetchRoute(link.to)}
                onFocus={() => prefetchRoute(link.to)}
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
          onClick={() => {
            setMenuLoaded(true)
            setOpen((v) => !v)
          }}
          onPointerEnter={() => setMenuLoaded(true)}
          aria-expanded={open}
          aria-label={open ? 'Закрыть меню' : 'Открыть меню'}
        >
          <span />
          <span />
          <span />
        </button>
      </nav>

      {menuLoaded && (
        <Suspense fallback={null}>
          <MobileMenu open={open} links={LINKS} />
        </Suspense>
      )}
    </header>
  )
}

export default Navbar
