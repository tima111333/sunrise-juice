import { Link } from 'react-router-dom'
import styles from './Footer.module.css'

/**
 * Волны сока — три SVG-слоя с разной скоростью и амплитудой.
 * Держим их на CSS-анимации: полноценный WebGL ради подвала не нужен,
 * а «многослойность» даёт то же ощущение глубины.
 *
 * Каждый слой залит градиентом от сочного гребня к тёмному низу: так нижняя
 * кромка волны совпадает с фоном футера и шва не видно даже когда слой
 * «дышит» по вертикали.
 */
const WAVE_CRESTS = ['#ffd08a', '#ffb066', '#ff8340']

function Waves() {
  return (
    <div className={styles.waves} aria-hidden="true">
      {WAVE_CRESTS.map((crest, i) => (
        <svg
          key={i}
          className={styles[`wave${i}`]}
          viewBox="0 0 1440 140"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id={`sunriseWave${i}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={crest} />
              <stop offset="100%" stopColor="#2d1b00" />
            </linearGradient>
          </defs>
          <path
            fill={`url(#sunriseWave${i})`}
            d="M0,70 C240,140 480,0 720,60 C960,120 1200,20 1440,70 L1440,140 L0,140 Z"
          />
        </svg>
      ))}
    </div>
  )
}

export function Footer() {
  return (
    <footer className={styles.footer}>
      <Waves />

      <div className={`container ${styles.inner}`}>
        <div className={styles.brandCol}>
          <span className={styles.logo}>
            SUNRISE<span>JUICE</span>
          </span>
          <p>Свежевыжатые соки с доставкой к завтраку. Отжато сегодня ночью.</p>
        </div>

        <nav className={styles.cols}>
          <div>
            <h4>Каталог</h4>
            <Link to="/products">Наши соки</Link>
            <Link to="/benefits">Польза</Link>
            <Link to="/delivery">Доставка</Link>
          </div>
          <div>
            <h4>Компания</h4>
            <Link to="/about">О нас</Link>
            <a href="mailto:hello@sunrisejuice.ru">hello@sunrisejuice.ru</a>
            <a href="tel:+78000000000">8 800 000-00-00</a>
          </div>
        </nav>
      </div>

      <div className={`container ${styles.bottom}`}>
        <span>© {new Date().getFullYear()} SUNRISE JUICE</span>
        <span>Сделано на React Three Fiber</span>
      </div>
    </footer>
  )
}

export default Footer
