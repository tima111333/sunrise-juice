import { copyFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * GitHub Pages отдаёт статику, поэтому прямой заход на /products вернёт 404 —
 * файла с таким путём на диске нет. Классическое лечение для SPA: положить
 * рядом 404.html с тем же содержимым. Pages отдаст его, не меняя адрес
 * в строке браузера, и React Router разберёт маршрут уже на клиенте.
 */
function spaFallback(outDir = 'dist') {
  return {
    name: 'spa-404-fallback',
    apply: 'build',
    closeBundle() {
      const dir = resolve(process.cwd(), outDir)
      copyFileSync(resolve(dir, 'index.html'), resolve(dir, '404.html'))
    },
  }
}

export default defineConfig(({ mode }) => ({
  /**
   * В проде сайт живёт в подпапке /sunrise-juice/, локально — в корне,
   * иначе dev-сервер пришлось бы открывать по адресу с префиксом.
   *
   * Ключ именно mode, а не command: у `vite preview` command тоже 'serve',
   * хотя раздаётся прод-сборка, — и preview искал бы ассеты не по тем путям,
   * по которым их разложил build.
   */
  base: mode === 'production' ? '/sunrise-juice/' : '/',

  plugins: [react(), spaFallback()],

  server: {
    port: 5173,
  },

  build: {
    target: 'es2020',
    rollupOptions: {
      output: {
        /**
         * Функция, а не объект со списками пакетов. При объектной записи
         * служебный модуль Vite для динамических импортов уезжал в чанк r3f,
         * стартовый скрипт импортировал его оттуда статически — и браузер
         * предзагружал three.js (683 КБ) ещё до первой отрисовки, хотя 3D
         * на первом экране грузится лениво.
         *
         * Здесь всё, что не из node_modules (включая служебные модули
         * сборщика), остаётся в стартовом чанке.
         */
        manualChunks(id) {
          // Хелпер динамических импортов — в отдельный крошечный чанк.
          // Иначе Rollup кладёт его в первый попавшийся общий чанк (у нас —
          // r3f), и стартовый скрипт тянет оттуда весь 3D-движок.
          if (id.includes('vite/preload-helper')) return 'preload'

          if (!id.includes('node_modules')) return

          // React и роутер — явным чанком. Без этого Rollup растаскивал их
          // по vendor-чанкам (react-dom уезжал в r3f), и стартовый скрипт
          // снова получал статическую связь с three.js.
          if (/node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom)[\\/]/.test(id))
            return 'react'

          if (id.includes('@react-three') || id.includes('postprocessing')) return 'r3f'
          if (/node_modules[\\/]three[\\/]/.test(id)) return 'three'
          // framer-motion отдельно от gsap/lenis: те нужны сразу (плавный
          // скролл и появление hero), а framer-motion — только в модалках,
          // панелях и мобильном меню, то есть уже после первой отрисовки.
          if (/framer-motion|motion-dom|motion-utils/.test(id)) return 'framer'
          if (/gsap|lenis/.test(id)) return 'scroll'
        },
      },
    },
  },
}))
