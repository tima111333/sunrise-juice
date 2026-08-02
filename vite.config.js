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
        manualChunks: {
          three: ['three'],
          r3f: ['@react-three/fiber', '@react-three/drei', '@react-three/postprocessing'],
          motion: ['gsap', 'framer-motion', 'lenis'],
        },
      },
    },
  },
}))
