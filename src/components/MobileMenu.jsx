import { AnimatePresence, motion } from 'framer-motion'
import { NavLink } from 'react-router-dom'
import { prefetchRoute } from '../lib/routes'
import styles from './Navbar.module.css'

/**
 * Выпадающее меню вынесено отдельным ленивым модулем: вместе с ним уезжает
 * framer-motion, который иначе висел бы на критическом пути первой отрисовки
 * ради анимации, нужной только после нажатия на бургер.
 */
export default function MobileMenu({ open, links }) {
  return (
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
            {links.map((link, i) => (
              <motion.li
                key={link.to}
                initial={{ opacity: 0, x: -24 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.05 + i * 0.06, duration: 0.4 }}
              >
                <NavLink
                  to={link.to}
                  end={link.to === '/'}
                  onPointerEnter={() => prefetchRoute(link.to)}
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
  )
}
